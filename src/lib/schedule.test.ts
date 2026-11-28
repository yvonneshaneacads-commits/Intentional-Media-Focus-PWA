import test from "node:test";
import assert from "node:assert/strict";
import {
  GRACE_MINUTES,
  blockMinutes,
  blockWindow,
  buildICS,
  mediaLocks,
  missedRecently,
  nextOccurrence,
  occurrenceForDate,
} from "./schedule.ts";
import type { MediaItem, ScheduleBlock } from "../types/schema.ts";

const baseBlock: ScheduleBlock = {
  id: "block_test",
  title: "Deep work",
  targetType: "playlist",
  targetId: "folder_cs",
  recurrence: "weekly",
  daysOfWeek: [1, 3, 5],
  startTime: "07:00",
  endTime: "07:45",
  focusObjective: "One lecture",
  notifyMinutesBefore: 5,
  status: "upcoming",
  completedDates: [],
  createdAt: "2026-01-01T00:00:00.000Z",
};

function media(id: string, folderId: string | null): MediaItem {
  return {
    id,
    youtubeId: "aircAruvnKk",
    type: "video",
    title: id,
    channelTitle: "Test",
    thumbnailUrl: "",
    durationSeconds: 600,
    intent: "growth",
    formatTag: "Lecture",
    status: "Unwatched",
    folderId,
    addedAt: "2026-01-01T00:00:00.000Z",
    lastWatchedAt: null,
    watchCount: 0,
  };
}

// 2026-12-07 is a Monday.
const mondayMorning = new Date(2026, 11, 7, 6, 30, 0);
const mondayDuring = new Date(2026, 11, 7, 7, 10, 0);
const mondayGrace = new Date(2026, 11, 7, 6, 55, 0);
const mondayEvening = new Date(2026, 11, 7, 9, 0, 0);

test("block minutes handle same-day windows", () => {
  assert.equal(blockMinutes(baseBlock), 45);
  assert.equal(blockMinutes({ startTime: "23:00", endTime: "01:00" }), 120);
});

test("weekly occurrences only land on selected days", () => {
  assert.ok(occurrenceForDate(baseBlock, mondayMorning));
  assert.equal(occurrenceForDate(baseBlock, new Date(2026, 11, 8, 6, 0, 0)), null);
});

test("the window opens 10 minutes early and closes at the end", () => {
  assert.equal(GRACE_MINUTES, 10);
  const early = blockWindow(baseBlock, new Date(2026, 11, 7, 6, 49, 0));
  assert.equal(early.state, "upcoming");
  const open = blockWindow(baseBlock, mondayGrace);
  assert.equal(open.state, "open");
  assert.equal(open.occurrence?.dateKey, "2026-12-07");
  const ended = blockWindow(baseBlock, mondayEvening);
  assert.equal(ended.state, "upcoming");
  assert.ok(ended.occurrence && ended.occurrence.start.getTime() > mondayEvening.getTime());
});

test("media inside a playlist block is locked until its window", () => {
  const folders = [{ id: "folder_cs", parentId: null }];
  const items = [media("m1", "folder_cs"), media("m2", null)];
  const locks = mediaLocks([baseBlock], items, folders, new Date(2026, 11, 7, 5, 0, 0));
  assert.ok(locks.m1);
  assert.equal(locks.m1.state, "upcoming");
  assert.equal(locks.m2, undefined);
});

test("completed occurrences unlock their media", () => {
  const folders = [{ id: "folder_cs", parentId: null }];
  const items = [media("m1", "folder_cs")];
  const completed = { ...baseBlock, completedDates: ["2026-12-07"] };
  const locks = mediaLocks([completed], items, folders, new Date(2026, 11, 7, 5, 0, 0));
  assert.equal(locks.m1, undefined);
});

test("missed detection looks at the last day", () => {
  const once: ScheduleBlock = {
    ...baseBlock,
    recurrence: "once",
    dateISO: "2026-12-05",
    startTime: "07:00",
    endTime: "07:45",
  };
  assert.equal(missedRecently([once], new Date(2026, 11, 5, 9, 0, 0)), true);
  assert.equal(missedRecently([{ ...once, completedDates: ["2026-12-05"] }], new Date(2026, 11, 5, 9, 0, 0)), false);
});

test("next occurrence is found within the fortnight", () => {
  const next = nextOccurrence(baseBlock, mondayEvening);
  assert.ok(next);
  assert.ok(next && next.start.getTime() > mondayEvening.getTime());
});

test("ics export carries recurrence and the alarm", () => {
  const ics = buildICS(baseBlock, mondayDuring);
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/);
  assert.match(ics, /TRIGGER:-PT5M/);
  assert.match(ics, /DTSTART:20261207T070000/);
});

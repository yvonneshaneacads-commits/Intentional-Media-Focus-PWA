import test from "node:test";
import assert from "node:assert/strict";
import { parseYoutubeInput, parseDuration, thumbnailUrl } from "./youtube.ts";

test("parses standard watch links", () => {
  const result = parseYoutubeInput("https://www.youtube.com/watch?v=aircAruvnKk&t=42s");
  assert.equal(result.kind, "video");
  assert.equal(result.kind === "video" && result.youtubeId, "aircAruvnKk");
});

test("parses short links and bare ids", () => {
  assert.deepEqual(parseYoutubeInput("youtu.be/IHZwWFHWa-w"), { kind: "video", youtubeId: "IHZwWFHWa-w" });
  assert.deepEqual(parseYoutubeInput("WUvTyaaNkzM"), { kind: "video", youtubeId: "WUvTyaaNkzM" });
});

test("parses playlists and channels", () => {
  const playlist = parseYoutubeInput("https://youtube.com/playlist?list=PL123abc");
  assert.equal(playlist.kind, "playlist");
  const channel = parseYoutubeInput("https://www.youtube.com/@3blue1brown");
  assert.equal(channel.kind, "channel");
  assert.equal(channel.kind === "channel" && channel.handle, "@3blue1brown");
  const byId = parseYoutubeInput("https://www.youtube.com/channel/UCYO_jab_esuFRV4b17AJtAw");
  assert.equal(byId.kind === "channel" && byId.channelId, "UCYO_jab_esuFRV4b17AJtAw");
});

test("refuses Shorts and foreign links", () => {
  const shorts = parseYoutubeInput("https://youtube.com/shorts/abc123");
  assert.equal(shorts.kind, "shorts");
  assert.equal(parseYoutubeInput("https://vimeo.com/123").kind, "invalid");
  assert.equal(parseYoutubeInput("").kind, "invalid");
});

test("duration parsing and thumbnails", () => {
  assert.equal(parseDuration("1:02:03"), 3723);
  assert.equal(parseDuration("12:30"), 750);
  assert.equal(parseDuration(90), 90);
  assert.equal(parseDuration("nope"), 0);
  assert.match(thumbnailUrl("abc"), /i\.ytimg\.com\/vi\/abc\/mqdefault\.jpg/);
});

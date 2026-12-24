/** Bundled by build.py: what the radio review page needs from the game's own code. */
import { allStations } from '../../../src/radio/stationInfo';
import { emblemSvg } from '../../../src/radio/emblems';
import { dialMarks } from '../../../src/radio/dial';
import { STATION_HOSTS } from '../../../src/audio/announcer/stationHosts';
import { PERSONAS } from '../../../src/audio/announcer/personas';
import { RECORDED_MIN } from '../../../src/audio/voice/Scheduler';

import { airable, parseExtraShows } from '../../../src/audio/voice/shows/extra';
import writers from '../../../src/audio/voice/shows/writers-shows.json';

export function data() {
  const stations = allStations();
  const marks = dialMarks(stations);
  return {
    recordedMin: RECORDED_MIN,
    /* the writers' shows the game holds back until their hosts are recorded */
    held: ((all, ok) => [...all.shows, ...all.ads].filter((s) => ![...ok.shows, ...ok.ads].some((k) => k.id === s.id)).map((s) => s.id))(parseExtraShows(writers as never), airable(parseExtraShows(writers as never))),
    stations: stations.map((s) => ({ id: s.id, name: s.name, kind: s.kind, freq: s.freq, badge: s.badge, label: s.kindLabel, genre: s.genre, about: s.about, talk: s.talk,
      mixes: s.mixes.map((m) => ({ t: m.title || m.url, dj: m.dj, min: m.minutes ?? 0 })), streams: s.streams.map((x) => x.name),
      pos: marks.find((m) => m.id === s.id)!.pos, svg: emblemSvg(s.id),
      dj: PERSONAS.find((p) => p.stationId === s.id), live: STATION_HOSTS.find((h) => h.stationId === s.id) })),
  };
}

// The synced facts, parsed once at import. Everything the site and the renders
// show about borer comes through here.
import benchJson from '../generated/bench.json' with { type: 'json' };
import mcpJson from '../generated/mcp.json' with { type: 'json' };
import pluginsJson from '../generated/plugins.json' with { type: 'json' };
import readmeJson from '../generated/readme.json' with { type: 'json' };
import releasesJson from '../generated/releases.json' with { type: 'json' };
import samplesJson from '../generated/samples.json' with { type: 'json' };
import { Bench, Mcp, Plugins, Readme, Releases, Samples } from './schema.ts';

export * from './schema.ts';

export const bench: Bench = Bench.parse(benchJson);
export const mcp: Mcp = Mcp.parse(mcpJson);
export const plugins: Plugins = Plugins.parse(pluginsJson);
export const readme: Readme = Readme.parse(readmeJson);
export const releases: Releases = Releases.parse(releasesJson);
export const samples: Samples = Samples.parse(samplesJson);

/** Returns the sample with this id; a missing one is a sync bug, so it throws. */
export function sample(id: string): Samples['samples'][number] {
  const found = samples.samples.find((s) => s.id === id);
  if (found === undefined) throw new Error(`no sample "${id}" in generated/samples.json`);
  return found;
}

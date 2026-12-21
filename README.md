# OpenAds.js

> A header bidding library built on Prebid.js for use to connect to TheTradeDesk's OpenAds service

This README is for developers who want to contribute to OpenAds.js.

[Activation Guide](https://partner.thetradedesk.com/v3/portal/openads/doc/OpenAdsActivation)

**Table of Contents**

- [Install](#Install)
- [Build](#Build)
- [Run](#Run)
- [Agent tooling](#agent-tooling)
- [Contribute](#Contribute)

## Agent tooling

Agents debugging a live Prebid.js page can use the repository's
[`prebid-chrome-devtools` skill](.agents/skills/prebid-chrome-devtools/SKILL.md).
It explains how to enable Chrome DevTools MCP's experimental third-party tools,
discover the Prebid.js tool group, and inspect auctions, bids, events, floors,
and cache eligibility. Invoke it as `$prebid-chrome-devtools` in clients that
support repository-scoped agent skills.

<a name="Usage"></a>

## Usage (as a npm dependency)

**Note**: versions prior to v10 required some Babel plugins to be configured when used as an NPM dependency -
refer to [v9 README](https://github.com/prebid/Prebid.js/blob/9.43.0/README.md). See also [customize build options](#customize-options)

```javascript
import oajs from 'openads.js';
import 'openads.js/modules/rubiconBidAdapter'; // imported modules will register themselves automatically with prebid
import 'openads.js/modules/appnexusBidAdapter';
oajs.processQueue();  // required to process existing oajs.queue blocks and setup any further oajs.queue execution

oajs.requestBids({
  ...
})
```

You can import just type definitions for every module from `types.d.ts`, and for the `oajs` global from `global.d.ts`:

```typescript
import 'openads.js/types.d.ts';
import 'openads.js/global.d.ts';
oajs.que.push(/* ... */)
```

Or, if your Prebid bundle uses a different global variable name:

```typescript
import type {PrebidJS} from 'openads.js/types.d.ts';
declare global {
    interface Window {
        myCustomPrebidGlobal: PrebidJS;
    }
}
```

### TypeScript configuration

Prebid's type definitions require TypeScript 5.7 or later, and the following `tsconfig.json` options:

| Option | Value |
| ------ | ----- |
| `moduleResolution` | `bundler`, `node16`, or `nodenext`, with a `module` that is valid for it |
| `target` | `ES2015` or later |
| `lib` | if you set it explicitly, it must include `DOM` and `ES2015` or later; the default for the targets above already includes both |

`moduleResolution: node10` is not supported - note that it is the default when `module` is `commonjs`.

Installing `@types/google-publisher-tag` improves type checking where Prebid's types refer to GPT ad
slots, such as the argument to `customGptSlotMatching`.

### Type checking bidder and provider parameters

Bid adapters, user ID modules and RTD modules that declare their parameter types have them checked when you name
them. When you pass configuration to `setConfig`, `mergeConfig`, `setBidderConfig`, `mergeBidderConfig`,
`addAdUnits` or `requestBids` directly, Prebid's types infer the names from the call:

```typescript
oajs.setConfig({
  userSync: {
    // error: `create` must be a boolean
    userIds: [{name: 'sharedId', params: {create: 'yes'}}]
  }
});
oajs.addAdUnits({
  code: 'slot',
  // error: `placementId` must be a number or a string
  bids: [{bidder: 'appnexus', params: {placementId: true}}]
});
```

Names that don't declare types (custom bidders, aliases, providers without typed parameters) accept any parameters.

If you build configuration or ad units in a variable first, TypeScript widens their names to `string` before Prebid
sees them, and their parameters are not checked. To keep the checks, name the providers or bidders in the variable's
type, with `satisfies` or a type annotation:

```typescript
import type {AdUnitDefinition, Config} from 'openads.js/types.d.ts';

const config = {
  userSync: {userIds: [{name: 'sharedId', params: {create: true}}]},
  realTimeData: {dataProviders: [{name: 'geolocation'}]}
} satisfies Partial<Config<'sharedId' | 'geolocation'>>;

const adUnits = [
  {code: 'slot', bids: [{bidder: 'appnexus', params: {placementId: 123}}]}
] satisfies AdUnitDefinition<'appnexus'>[];

oajs.setConfig(config);
oajs.addAdUnits(adUnits);
```

A name that isn't listed in the type is rejected, so list custom ones too (`Config<'sharedId' | 'myCustomId'>`).
Without names (`satisfies Partial<Config>`, `AdUnitDefinition[]`), parameters are not checked. `as const` doesn't
work, because Prebid's types expect mutable arrays.

<a id="customize-options"></a>

### Customize build options

Prebid.js allows you to set the following build options:

| Name | Type | Description | Default | 
| ---- | ---- | ----------- | ------- |
| globalVarName | String | Prebid global variable name | `"oajs"` | 
| defineGlobal | Boolean | If false, do not set a global variable | `true` | 
| distUrlBase |  String | Base URL to use for dynamically loaded modules (e.g. debugging-standalone.js) | `"https://cdn.jsdelivr.net/npm/prebid.js/dist/chunks/"` |

These options can be customized via the webpack loader or the Rollup-compatible plugin.
For details and examples, see [Customize build options](customize/README.md).

<a id="bundlers"></a>

### Using other compilers and bundlers

The npm package contains precompiled JavaScript (under `dist/src`, which the package exports point to), so Prebid.js can be
bundled with any toolchain - it does not need Babel, or any Prebid-specific compilation, in your project.

#### Choosing modules

When Prebid.js is an npm dependency, there is no `--modules` option: the modules in your bundle are the ones your code imports.
Each one is imported by its name in Prebid's [`modules`](modules) directory (the same names `gulp build --modules` takes).
The examples below build this entry file:

```javascript
// src/index.js
import oajs from 'openads.js';

// bid adapters
import 'openads.js/modules/appnexusBidAdapter';
import 'openads.js/modules/rubiconBidAdapter';

// other modules
import 'openads.js/modules/consentManagementTcf';
import 'openads.js/modules/tcfControl';
import 'openads.js/modules/priceFloors';

// submodules need their parent module, which you must import yourself
import 'openads.js/modules/userId';
import 'openads.js/modules/sharedIdSystem';

oajs.processQueue();
```

Unlike `gulp build`, importing a submodule does not pull in its parent: `sharedIdSystem` does nothing without `userId`, and the same goes for
RTD providers (`rtdModule`), first party data submodules (`fpdModule`) and video submodules (`videoModule`). The full list is in
[`modules/.submodules.json`](modules/.submodules.json).

#### webpack + SWC

A webpack project that compiles its own code with [SWC](https://swc.rs/):

```bash
npm install openads.js
npm install --save-dev webpack webpack-cli @swc/core swc-loader
```

```javascript
// webpack.config.js
module.exports = {
  mode: 'production',
  entry: './src/index.js', // the entry file from "Choosing modules" above
  output: { filename: 'bundle.js', path: __dirname + '/dist' },
  module: {
    rules: [
      {
        test: /\.m?js$/,
        // Prebid's npm files are already compiled; running them through SWC again only makes the bundle larger
        exclude: /node_modules[\\/]openads\.js[\\/]/,
        use: {
          loader: 'swc-loader',
          options: {
            jsc: { target: 'es2020', parser: { syntax: 'ecmascript' } }
          }
        }
      }
    ]
  }
};
```

Notes:

- Prebid's npm files target the browsers in Prebid's `browserslist` (see `package.json`). If you need to support older browsers, remove the `exclude`
  so SWC also compiles Prebid; expect a somewhat larger bundle.
- If your `package.json` has `"type": "commonjs"` (the default of recent `npm init`) and your own source files use `import`, add `type: 'javascript/auto'`
  to the rule, or webpack will reject them.
- To set [build options](#customize-options) such as `globalVarName`, add `openads.js/customize/webpackLoader` as described in [Customize build options](customize/README.md).

#### Bun

[Bun](https://bun.sh/)'s bundler needs no configuration to build the entry file above:

```bash
bun add openads.js
bun build ./src/index.js --outfile=dist/bundle.js --minify --target=browser
```

To set [build options](#customize-options), use `Bun.build` with a plugin that serves Prebid's build options module, using the
helper from `openads.js/customize/virtualBuildOptions.mjs`:

```javascript
// build.mjs - run with `bun build.mjs`
import path from 'node:path';
import { getBuildOptionsVirtualModuleId, renderBuildOptionsVirtualModule } from 'openads.js/customize/virtualBuildOptions.mjs';

const buildOptionsModule = path.normalize(getBuildOptionsVirtualModuleId());

const result = await Bun.build({
  entrypoints: ['./src/index.js'],
  outdir: './dist',
  target: 'browser',
  minify: true,
  plugins: [{
    name: 'prebid-build-options',
    setup(build) {
      build.onLoad({ filter: /[\\/]prebid\.js[\\/]dist[\\/]src[\\/]buildOptions\.mjs$/ }, async (args) => {
        if (path.normalize(args.path) !== buildOptionsModule) return undefined;
        return {
          contents: await renderBuildOptionsVirtualModule({ globalVarName: 'myPbjs' }),
          loader: 'js'
        };
      });
    }
  }]
});

if (!result.success) {
  console.error(result.logs);
  process.exit(1);
}
```

<a name="Install"></a>

## Install

    $ git clone https://github.com/OpenAds-Auction/OpenAdsJs.git
    $ cd OpenAdsJs
    $ npm ci

*Note:* You need to have `NodeJS` 12.16.1 or greater installed.

*Note:* This project uses gulp 4.0. You'll need to have `gulp-cli` installed globally prior to running `npm ci`.

If you have a previous version of `gulp` installed globally, remove it first: `npm rm gulp -g`

Then install gulp-cli globally: `npm install gulp-cli -g`


<a name="Build"></a>

## Build for Development

To build the project on your local machine we recommend running:

    $ gulp serve-and-test --file <spec_file.js>

This will run testing but not linting. A web server will start at `http://localhost:9999` serving from the project root and generates the following files:

+ `./build/dev/openads.js` - Full source code for dev and debug
+ `./build/dev/openads.js.map` - Source map for dev and debug
+ `./build/dev/prebid-core.js`
+ `./build/dev/prebid-core.js.map`

Development may be a bit slower but if you prefer linting and additional watch files you can also run:

    $ gulp serve


### Build Optimization

The standard build output contains all the available modules from within the `modules` folder.

You can specify the modules to be included with the `--modules` CLI argument.

For example: `gulp serve --modules=openadsServerBidAdapter,userId,uid2IdSystem`

**Build standalone openads.js**

- Clone the repo, run `npm ci`
- Then run the build:

        $ gulp build --modules=openadsServerBidAdapter,userId,uid2IdSystem

Alternatively, a `.json` file can be specified that contains a list of modules:

    $ gulp build --modules=modules.json

With `modules.json` containing the following:
```json
[
  "openadsServerBidAdapter",
  "userId",
  "uid2IdSystem"
]
```

**Build once, bundle multiple times**

If you need to generate multiple distinct bundles from the same version, you can reuse a single build with:

```
gulp build
gulp bundle --tag one --modules=one.json
gulp bundle --tag two --modules=two.json
```

<a name="Run"></a>

### Excluding particular features from the build

You may instruct the build to exclude code for some features:

```
gulp build --disable NATIVE --modules=openadsServerBidAdapter,userId,uid2IdSystem
```

Features that can be disabled this way are:

 - `VIDEO` - support for video bids
 - `NATIVE` - support for native bids
 - `UID2_CSTG` - support for UID2 client side token generation
 - `GREEDY` - disables the use of blocking, "greedy" promises
 - `LOG_NON_ERROR` - support for non-error console messages
 - `LOG_ERROR` - support for error console messages

## Unminified code

You can get a version of the code that's unminified for debugging with `build-bundle-dev`:

```bash
gulp build-bundle-dev --modules=bidderA,module1,...
```

The results will be in `build/dev/openads.js`.

## ES5 Output Support

For compatibility with older parsers or environments that require ES5 syntax, use the `--ES5` flag:

```bash
gulp build-bundle-dev --modules=bidderA,module1,... --ES5
```

## Test locally

To lint the code:

```bash
gulp lint
```

To run the unit tests:

```bash
gulp test
```

To run the unit tests for a particular file:
```bash
gulp test --file "test/spec/modules/openadsServerBidAdapter_spec.js" --nolint
```

To generate the code coverage reports (lcov, one file per chunk under `build/coverage/chunks`):

```bash
gulp test-coverage
```

For development:

```javascript
(function() {
    var d = document, pbs = d.createElement('script'), pro = d.location.protocol;
    pbs.type = 'text/javascript';
    pbs.src = ((pro === 'https:') ? 'https' : 'http') + './build/dev/openads.js';
    var target = document.getElementsByTagName('head')[0];
    target.insertBefore(pbs, target.firstChild);
})();
```

For deployment:

```javascript
(function() {
    var d = document, pbs = d.createElement('script'), pro = d.location.protocol;
    pbs.type = 'text/javascript';
    pbs.src = ((pro === 'https:') ? 'https' : 'http') + './build/dist/openads.js';
    var target = document.getElementsByTagName('head')[0];
    target.insertBefore(pbs, target.firstChild);
})();
```

Build and run the project locally with:

```bash
gulp serve
```

This runs `lint` and `test`, then starts a web server at `http://localhost:9999` serving from the project root.
Navigate to your example implementation to test, and if your `openads.js` file is sourced from the `./build/dev`
directory you will have sourcemaps available in your browser's developer tools.

To run the example file, go to:

+ `http://localhost:9999/integrationExamples/gpt/hello_world.html`

As you make code changes, the bundles will be rebuilt and the page reloaded automatically.

<a name="Contribute"></a>

## Contribute

We welcome contributions to OpenAdsJs in form of issues and PRs in this repository. If your change applies to both Prebid.js as well as OpenAdsJs, please submit it to the [Prebid.js repository](https://github.com/prebid/Prebid.js) as we will pull in relevant upstream changes.

### Code Quality

Code quality is defined by `.eslintrc` and errors are reported in the terminal.

If you are contributing code, you should [configure your editor](http://eslint.org/docs/user-guide/integrations#editors) with the provided `.eslintrc` settings.

### Unit Testing

The unit tests run in real browsers under [Vitest Browser Mode](https://vitest.dev/guide/browser/). See
[test/vitest/README.md](test/vitest/README.md) for how they are run and the options.

        $ gulp test-only --browsers=chrome,firefox

`--browsers` takes `chrome`, `firefox`, `safari` (the installed Safari, on macOS), `edge` or `webkit`.

To re-run the tests as you edit, use

        $ gulp serve-and-test

which re-precompiles changed sources and re-runs the specs that import them (Vitest's watch mode). Vitest prints
the results in the console.

Detailed code coverage reporting can be generated explicitly with

        $ gulp test-only --coverage

The results will be in

        ./build/coverage/chunks

*Note*: Starting in June 2016, all pull requests to Prebid.js need to include tests with greater than 80% code coverage before they can be merged.  For more information, see [#421](https://github.com/prebid/Prebid.js/issues/421).

For instructions on writing tests for Prebid.js, see [Testing Prebid.js](https://prebid.org/dev-docs/testing-prebid.html).

### Supported Browsers

Prebid.js is supported on IE11 and modern browsers until 5.x. 6.x+ transpiles to target >0.25%; not dead. 11.21+ adds not ios_saf 11; 11.21 through 11.30 omitted not dead, which 11.31 restored. See `browserslist` in [package.json](package.json) for the current target.

### Governance
Review our governance model [here](https://github.com/prebid/Prebid.js/tree/master/governance.md).
### END

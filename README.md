# unplugin-ast

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![JSR][jsr-src]][jsr-href]
[![Unit Test][unit-test-src]][unit-test-href]

Manipulate the AST to transform your code.

## Installation

```bash
npm i unplugin-ast
```

<details>
<summary>Vite</summary><br>

```ts
// vite.config.ts
import AST from 'unplugin-ast/vite'

export default defineConfig({
  plugins: [AST()],
})
```

<br></details>

<details>
<summary>Rollup</summary><br>

```ts
// rollup.config.js
import AST from 'unplugin-ast/rollup'

export default {
  plugins: [AST()],
}
```

<br></details>

<details>
<summary>Rolldown / tsdown</summary><br>

```ts
// rolldown.config.ts / tsdown.config.ts
import AST from 'unplugin-ast/rolldown'

export default {
  plugins: [AST()],
}
```

<br></details>

<details>
<summary>esbuild</summary><br>

```ts
import { build } from 'esbuild'
import AST from 'unplugin-ast/esbuild'

build({
  plugins: [AST()],
})
```

<br></details>

<details>
<summary>Webpack</summary><br>

```js
// webpack.config.js
import AST from 'unplugin-ast/webpack'

export default {
  /* ... */
  plugins: [AST()],
}
```

<br></details>

<details>
<summary>Rspack</summary><br>

```ts
// rspack.config.js
import AST from 'unplugin-ast/rspack'

export default {
  /* ... */
  plugins: [AST()],
}
```

<br></details>

## Configuration

The following show the default values of the configuration

```ts
AST({
  // filters for transforming targets
  include: [/\.[jt]sx?$/],
  exclude: undefined,

  // Rollup and esbuild do not support using enforce to control the order of plugins. Users need to maintain the order manually.
  enforce: undefined,

  // https://yuku.fyi/javascript/parse/
  parserOptions: {},

  // Refer to Custom Transformers belows
  transformer: [],
})
```

## Transformers

AST nodes follow ESTree / TypeScript-ESTree. Everything from [`yuku`](https://yuku.fyi/javascript/)
(`parse`, `walk`, `b`, `print`, and all node types) is re-exported from
`unplugin-ast/yuku`, and the `ast` namespace bundles the typed guards (`ast.is`),
builders (`ast.b`), walker (`ast.walk`), and utilities (`ast.unwrap`, …) from
`yuku/utils`. No additional Yuku packages are required.

```ts
import { ast, type CallExpression } from 'unplugin-ast/yuku'
```

### Built-in Transformers

#### RemoveWrapperFunction

```ts
import { RemoveWrapperFunction } from 'unplugin-ast/transformers'

/**
 * Removes wrapper function. e.g `defineComponent`, `defineConfig`...
 * @param functionNames - function names to remove
 *
 * @example defineComponent()
 * @example tw`text-red-500 ${expr}`
 */
export function RemoveWrapperFunction(
  functionNames: Arrayable<string>,
): Transformer<CallExpression | TaggedTemplateExpression>
```

Transforms:

```ts
export default defineConfig(config)
```

To:

```ts
export default config
```

#### RemoveNode

```ts
import { RemoveNode } from 'unplugin-ast/transformers'

/**
 * Removes arbitrary nodes.
 */
export function RemoveNode(
  onNode: (
    node: Node,
    parent: Node | null | undefined,
    index: number | null | undefined,
  ) => Awaitable<boolean>,
): Transformer
```

### Custom Transformers

```ts
import type { Transformer } from 'unplugin-ast'
import type { CallExpression } from 'unplugin-ast/yuku'

export const RemoveWrapperFunction = (
  functionNames: string[],
): Transformer<CallExpression> => ({
  onNode: (node) =>
    node.type === 'CallExpression' &&
    node.callee.type === 'Identifier' &&
    functionNames.includes(node.callee.name),

  transform(node) {
    return node.arguments[0]
  },
})
```

## Sponsors

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/sxzz/sponsors/sponsors.svg">
    <img src='https://cdn.jsdelivr.net/gh/sxzz/sponsors/sponsors.svg'/>
  </a>
</p>

## License

[MIT](./LICENSE) License © 2022-PRESENT [三咲智子](https://github.com/sxzz)

<!-- Badges -->

[npm-version-src]: https://img.shields.io/npm/v/unplugin-ast.svg
[npm-version-href]: https://npmjs.com/package/unplugin-ast
[npm-downloads-src]: https://img.shields.io/npm/dm/unplugin-ast
[npm-downloads-href]: https://www.npmcharts.com/compare/unplugin-ast?interval=30
[jsr-src]: https://jsr.io/badges/@unplugin/ast
[jsr-href]: https://jsr.io/@unplugin/ast
[unit-test-src]: https://github.com/unplugin/unplugin-ast/actions/workflows/unit-test.yml/badge.svg
[unit-test-href]: https://github.com/unplugin/unplugin-ast/actions/workflows/unit-test.yml

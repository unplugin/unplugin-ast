import { toArray, type Arrayable } from '@antfu/utils'
import type { Transformer } from './types.ts'
import type { FilterPattern } from 'unplugin'
import type { ParseOptions } from 'yuku'

const DEFAULT_INCLUDE = /\.[jt]sx?$/

export interface Options {
  /** @default [/\.[jt]sx?$/] */
  include?: FilterPattern
  exclude?: FilterPattern
  enforce?: 'post' | 'pre' | undefined
  parserOptions?: ParseOptions
  transformer?: Arrayable<Transformer<any>>
}

type Overwrite<T, U> = Pick<T, Exclude<keyof T, keyof U>> & U

export type OptionsResolved = Overwrite<
  Required<Options>,
  {
    exclude: Options['exclude']
    enforce: Options['enforce']
    transformer: Transformer<any>[]
  }
>

export function resolveOptions(options: Options): OptionsResolved {
  return {
    include: options.include || [DEFAULT_INCLUDE],
    exclude: options.exclude || undefined,
    enforce: options.enforce || undefined,
    parserOptions: options.parserOptions || {},
    transformer: toArray(options.transformer),
  }
}

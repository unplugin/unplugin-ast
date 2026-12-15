import { MagicString, MagicStringAST } from 'magic-string-ast'
import { parse, print, walk, type Node, type ParseOptions } from 'yuku'
import { useNodeRef } from './utils.ts'
import type { OptionsResolved } from './options.ts'
import type { Transformer, TransformerParsed } from './types.ts'
import type { RolldownString } from 'rolldown-string'

const JS_EXT_RE = /\.[cm]?[jt]sx?$/
const QUERY_RE = /[?#].*$/

function parseProgram(code: string, id: string, parserOptions: ParseOptions) {
  // Prefer the extension at the end of the id (e.g. `foo.vue?lang.ts`),
  // otherwise fall back to the path without query and hash.
  const path = JS_EXT_RE.test(id) ? id : id.replace(QUERY_RE, '')
  const result = parse(code, { path, ...parserOptions })
  const error = result.diagnostics.find(
    (diagnostic) => diagnostic.severity === 'error',
  )
  if (error) {
    throw new SyntaxError(`${error.message} (${id}:${error.start})`)
  }
  return result.program
}

function parseReplacement(
  code: string,
  id: string,
  parserOptions: ParseOptions,
): Node {
  const block = parseProgram(`{${code}}`, id, parserOptions).body[0]
  if (block?.type !== 'BlockStatement' || !block.body[0]) {
    throw new SyntaxError('Transformer returned an empty replacement')
  }
  return block.body[0]
}

async function getTransformersByFile(transformer: Transformer[], id: string) {
  const transformers = (
    await Promise.all(
      transformer.map(async (t): Promise<TransformerParsed | undefined> => {
        if (t.transformInclude && !(await t.transformInclude(id)))
          return undefined
        return {
          transformer: t,
          nodes: [],
        }
      }),
    )
  ).filter((t): t is TransformerParsed => !!t)
  return transformers
}

export async function transform(
  source: string | RolldownString,
  id: string,
  options: Pick<OptionsResolved, 'parserOptions' | 'transformer'>,
): Promise<RolldownString | undefined> {
  const transformers = await getTransformersByFile(options.transformer, id)
  if (!transformers.length) return

  const code = source.toString()
  const program = parseProgram(code, id, options.parserOptions)

  const visited: [node: Node, parent: Node | null, index: number | null][] = []
  walk(program, {
    enter(node, context) {
      visited.push([node, context.parent, context.index])
    },
  })

  const getNodeRef = useNodeRef()
  for (const [node, parent, index] of visited) {
    for (const { transformer, nodes } of transformers) {
      if (
        transformer.onNode &&
        !(await transformer.onNode(node, parent, index))
      )
        continue
      nodes.push(getNodeRef(node))
    }
  }

  const s =
    typeof source === 'string'
      ? new MagicString(source, { filename: id })
      : source
  const msa = new MagicStringAST(s as MagicString)
  for (const { transformer, nodes } of transformers) {
    for (const node of nodes) {
      const value = node.value
      if (!value) continue
      const result = await transformer.transform(value, code, { id })

      if (result) {
        let newAST: Node
        if (typeof result === 'string') {
          msa.overwriteNode(value, result)
          newAST = parseReplacement(result, id, options.parserOptions)
          if (newAST.type === 'ExpressionStatement') {
            newAST = newAST.expression
          }
          newAST.start = value.start
          newAST.end = value.end
        } else {
          let code = print(result).code
          if (result.type.endsWith('Expression')) code = `(${code})`
          msa.overwriteNode(value, code)
          newAST = {
            ...result,
            start: value.start,
            end: value.end,
          }
        }

        node.set(newAST)
      } else if (result === false) {
        // removes node
        node.set(undefined)
        msa.removeNode(value)
      }
    }
  }

  for (const { transformer } of transformers) {
    await transformer.finalize?.(msa)
  }

  return s
}

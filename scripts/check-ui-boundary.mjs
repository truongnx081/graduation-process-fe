import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'

const errors = []
function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) { scan(path); continue }
    if (!/\.tsx?$/.test(path)) continue
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    function report(node, message) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source))
      errors.push(`${path}:${line + 1}: ${message}`)
    }
    function visit(node) {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && /^antd(?:\/|$)/.test(node.moduleSpecifier.text)) {
        const clause = node.importClause
        const bindings = clause?.namedBindings
        const typeOnly = clause?.isTypeOnly || (!clause?.name && bindings && ts.isNamedImports(bindings) && bindings.elements.every(item => item.isTypeOnly))
        if (!typeOnly) report(node, 'Import runtime controls from @/components/ui, not antd.')
      }
      if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ['button', 'input', 'select', 'textarea', 'table'].includes(node.tagName.getText(source))) {
        report(node, 'Use a shared UI component instead of a native control.')
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
}
scan('src/features')
scan('src/components/layout')
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
else console.log('UI boundary: all feature and layout controls use common components.')

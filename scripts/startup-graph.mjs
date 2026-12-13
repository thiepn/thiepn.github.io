import ts from 'typescript';
import { gzipSync } from 'node:zlib';

// Static imports and preloads are unconditional. Include each mutually exclusive
// language in a separate graph. Browser measurements also count runtime requests.
export function startupGraph(html, page, read, extra = []) {
  const files = new Set();
  let bytes = 0;
  const visit = (ref, parent) => {
    const url = new URL(ref, parent);
    if (url.origin !== 'https://thiepn.dev') throw Error('Unmeasured external script: '+url);
    if (files.has(url.href)) return;
    files.add(url.href);
    const source = read(url.pathname.slice(1));
    bytes += gzipSync(source,{level:9}).length;
    imports(source.toString(),url);
  };
  function imports(source, parent) {
    const ast = ts.createSourceFile('asset.js',source,ts.ScriptTarget.Latest,false,ts.ScriptKind.JS);
    for(const node of ast.statements) {
      if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node)) && node.moduleSpecifier)
        visit(node.moduleSpecifier.text,parent);
    }
  }
  const base = new URL(page,'https://thiepn.dev/');
  for (const [tag, body] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>|<link\b[^>]*>/gi)) {
    const attr = name => tag.split('>')[0].match(new RegExp(String.raw`\s${name}\s*=\s*["']([^"']+)["']`,'i'))?.[1];
    if(body===undefined) {
      if(attr('rel')==='modulepreload'||(attr('rel')==='preload' && attr('as')==='script')) visit(attr('href'),base);
    } else if(!attr('type') || /^(module|(?:text|application)\/javascript)$/.test(attr('type'))) {
      if(attr('src')) visit(attr('src'),base);
      else if(body.trim()) {
        bytes+=gzipSync(body,{level:9}).length;
        imports(body,base);
      }
    }
  }
  for(const file of extra)visit(file,base);
  return {bytes,files};
}

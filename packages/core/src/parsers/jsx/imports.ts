import { mapImportDeclarationToMitosisImport } from '@/helpers/mitosis-imports';
import * as babel from '@babel/core';
import { Context, ParseMitosisOptions } from './types';

export const handleImportDeclaration = ({
  options,
  path,
  context,
}: {
  options: Partial<ParseMitosisOptions>;
  path: babel.NodePath<babel.types.ImportDeclaration>;
  context: Context;
}) => {
  // @builder.io/mitosis or React imports compile away
  const customPackages = options?.compileAwayPackages || [];
  if (
    ['react', '@builder.io/mitosis', '@emotion/react', ...customPackages].includes(
      path.node.source.value,
    )
  ) {
    path.remove();
    return;
  }
  const importObject = mapImportDeclarationToMitosisImport(path.node);
  const resolvedImport = context.builder.resolvedImports?.find(
    (rImport) => rImport.path === importObject.path,
  );
  if (resolvedImport) {
    delete importObject.imports[resolvedImport.value];
  }

  // keep side-effect imports like `import './styles.css'`, which have no specifiers
  const isSideEffectImport =
    path.node.specifiers.length === 0 && importObject.importKind !== 'type';
  if (isSideEffectImport || Object.keys(importObject.imports).length > 0) {
    context.builder.component.imports.push(importObject);
  }

  path.remove();
};

import { stripStateAndPropsRefs } from '@/helpers/strip-state-and-props-refs';
import { MitosisNode } from '@/types/mitosis-node';

// This should really be a preprocessor mapping the `class` attribute binding based on what other values have
// to make this more pluggable
export function collectClassString(json: MitosisNode): string | null {
  const staticClasses: string[] = [];

  if (json.properties.class) {
    staticClasses.push(json.properties.class);
    delete json.properties.class;
  }
  if (json.properties.className) {
    staticClasses.push(json.properties.className);
    delete json.properties.className;
  }

  const dynamicClasses: string[] = [];
  if (typeof json.bindings.class?.code === 'string') {
    dynamicClasses.push(json.bindings.class.code as any);
    delete json.bindings.class;
  }
  if (typeof json.bindings.className?.code === 'string') {
    dynamicClasses.push(json.bindings.className.code as any);
    delete json.bindings.className;
  }

  const bindings = dynamicClasses.map(
    (code) => `\${${stripStateAndPropsRefs(code, { replaceWith: 'this.' })}}`,
  );
  const classes = [...staticClasses, ...bindings].join(' ');

  if (!classes) {
    return null;
  }

  // The template goes through Prettier's HTML parser. Quotes keep a binding with spaces in one piece there, but a
  // binding that has double quotes or line breaks of its own would get mangled inside them.
  if (classes.includes('"') || bindings.some((binding) => binding.includes('\n'))) {
    return classes === bindings[0] ? classes : `\${\`${classes}\`}`;
  }

  return `"${classes}"`;
}

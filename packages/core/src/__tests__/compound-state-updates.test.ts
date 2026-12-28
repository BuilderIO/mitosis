import { componentToAngular } from '@/generators/angular';
import { componentToReact } from '@/generators/react';
import { componentToSolid } from '@/generators/solid';
import { parseJsx } from '@/parsers/jsx';

const component = parseJsx(`
  import { useStore } from '@builder.io/mitosis';

  export default function MyComponent(props) {
    const state = useStore({
      count: 0,
      n: 1,
      name: '',
      flag: true,
      maybe: null,
      add() {
        state.count += 1;
        state.count -= props.step;
        state.n *= props.a + props.b;
        state.name ||= 'default';
        state.flag &&= props.enabled;
        state.maybe ??= props.fallback;
        state.count = 5;
      },
      step() {
        state.count++;
        --state.count;
      },
    });

    return (
      <div>
        <button onClick={() => (state.count += 1)}>add</button>
        <button onClick={() => state.count++}>inc</button>
        <button onClick={() => --state.count}>dec</button>
      </div>
    );
  }
`);

// matches `count++`, `count()++`, `--count`, `++count()` and the like
const RAW_UPDATE = /count(\(\))?\s*(\+\+|--)|(\+\+|--)\s*count/;

describe('compound state updates', () => {
  test('React useState', () => {
    const output = componentToReact({ stateType: 'useState' })({ component });
    expect(output).toContain('setCount(count + 1)');
    expect(output).toContain('setCount(count - props.step)');
    expect(output).toContain('setN(n * (props.a + props.b))');
    expect(output).toContain('setName(name || "default")');
    expect(output).toContain('setFlag(flag && props.enabled)');
    expect(output).toContain('setMaybe(maybe ?? props.fallback)');
    expect(output).toContain('setCount(5)');
    expect(output).toContain('onClick={(event) => setCount(count + 1)}');
    expect(output).toContain('onClick={(event) => setCount(count - 1)}');
    expect(output).not.toMatch(RAW_UPDATE);
    expect(output).not.toContain('setCount(1)');
  });

  test('Solid signals', () => {
    const output = componentToSolid({ state: 'signals' })({ component });
    expect(output).toContain('setCount(count() + 1)');
    expect(output).toContain('setCount(count() - props.step)');
    expect(output).toContain('setN(n() * (props.a + props.b))');
    expect(output).toContain('setName(name() || "default")');
    expect(output).toContain('setFlag(flag() && props.enabled)');
    expect(output).toContain('setMaybe(maybe() ?? props.fallback)');
    expect(output).toContain('setCount(5)');
    expect(output).toContain('onClick={(event) => setCount(count() - 1)}');
    expect(output).not.toMatch(RAW_UPDATE);
    expect(output).not.toContain('setCount(1)');
  });

  test('Solid store', () => {
    const output = componentToSolid({ state: 'store' })({ component });
    expect(output).toContain('setCount(reconcile(count + 1))');
    expect(output).toContain('setN(reconcile(n * (props.a + props.b)))');
    expect(output).toContain('setCount(reconcile(5))');
    expect(output).not.toMatch(RAW_UPDATE);
    expect(output).not.toContain('setCount(reconcile(1))');
  });

  test('Angular signals', () => {
    const angularComponent = parseJsx(`
      import { useStore } from '@builder.io/mitosis';

      export default function MyComponent(props) {
        const state = useStore({
          count: 0,
          n: 1,
          maybe: null,
          add() {
            state.count += 1;
            state.n *= props.a + props.b;
            state.maybe ??= props.fallback;
            state.count = 5;
          },
        });

        return <button onClick={() => (state.count += 1)}>add</button>;
      }
    `);
    const output = componentToAngular({ api: 'signals', standalone: true })({
      component: angularComponent,
    });
    expect(output).toContain('(click)="count.set(count() + 1)"');
    expect(output).toContain('this.count.set(this.count() + 1)');
    expect(output).toContain('this.n.set(this.n() * (this.a() + this.b()))');
    expect(output).toContain('this.maybe.set(this.maybe() ?? this.fallback())');
    expect(output).toContain('this.count.set(5)');
    expect(output).not.toContain('count.set(1)');
  });
});

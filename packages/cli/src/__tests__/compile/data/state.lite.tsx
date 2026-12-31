import { useStore } from '@builder.io/mitosis';

export default function MyComponent() {
  const state = useStore({ name: 'Steve' });

  return <input value={state.name} onChange={(event) => (state.name = event.target.value)} />;
}

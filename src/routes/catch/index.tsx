import { $, Catch, component$ } from "@qwik.dev/core";
import { Thrower } from "../../components/thrower";

export default component$(() => {
  return (
    <>
      <h1>Throw inside a Catch boundary</h1>
      <Catch
        fallback$={$((error) => (
          <p id="fallback">Caught: {error.message}</p>
        ))}
      >
        <Thrower />
      </Catch>
    </>
  );
});

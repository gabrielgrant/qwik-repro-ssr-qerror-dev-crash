import { component$ } from "@qwik.dev/core";
import { Thrower } from "../../components/thrower";

export default component$(() => {
  return (
    <>
      <h1>Uncaught throw during SSR</h1>
      <Thrower />
    </>
  );
});

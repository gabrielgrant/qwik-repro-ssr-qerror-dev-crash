import { component$ } from "@qwik.dev/core";

export const Thrower = component$(() => {
  throw new Error("Thrower: thrown during render");
});

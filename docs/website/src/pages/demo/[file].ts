// The scripts and the stylesheet of the demo. Only the page of the demo loads them
import type { APIRoute, GetStaticPaths } from "astro";
import { script, styles, zipScript } from "virtual:demo-app";

export const getStaticPaths = (() => [
  { params: { file: script.name }, props: { text: script.text, type: "text/javascript" } },
  { params: { file: zipScript.name }, props: { text: zipScript.text, type: "text/javascript" } },
  { params: { file: styles.name }, props: { text: styles.text, type: "text/css" } },
]) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => new Response(props.text, { headers: { "Content-Type": `${props.type}; charset=utf-8` } });

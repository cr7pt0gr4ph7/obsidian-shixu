---
type: Concept
---
# Thunderbird add-on

Planned: captures a mail or text selected in it, with a `mid:` link back to the mail, and shows today's tasks. It will be in `packages/thunderbird-addon/` as `@quiet-tasks/thunderbird-addon`.

It talks to the plugin as [[external-apps]] describes, with the client from `packages/app-client/`; [[packages/app-client/src/links.ts#mailLink]] makes the link from the mail's `Message-ID`.

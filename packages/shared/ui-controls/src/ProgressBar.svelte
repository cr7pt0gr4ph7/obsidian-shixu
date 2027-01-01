<script lang="ts">
  // Bar filled up to a percentage. A bar with a text beside it that says the same leaves out `announced`
  let { percent, class: cls, fillClass, announced = false }: { percent: number; class: string; fillClass: string; announced?: boolean } = $props();
</script>

<div
  class={cls}
  role={announced ? "progressbar" : undefined}
  aria-valuemin={announced ? 0 : undefined}
  aria-valuemax={announced ? 100 : undefined}
  aria-valuenow={announced ? percent : undefined}
>
  <div class={fillClass} style:width="{percent}%"></div>
</div>

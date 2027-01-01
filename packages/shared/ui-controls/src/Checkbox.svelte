<script lang="ts">
  // Checkbox or switch with its label behind it
  let {
    label,
    checked = $bindable(),
    onChange,
    class: cls = "qx-toggle",
    inputClass,
    isSwitch = false,
    disabled = false,
  }: {
    label: string;
    checked: boolean;
    /** Called with the new state, for a state that isn't bound */
    onChange?: (checked: boolean) => void;
    class?: string;
    inputClass?: string;
    /** Announced as a switch: it applies something right away or turns it on and off */
    isSwitch?: boolean;
    disabled?: boolean;
  } = $props();
</script>

<label class={[cls, { "is-disabled": disabled }]}
  ><input type="checkbox" role={isSwitch ? "switch" : undefined} class={inputClass} bind:checked {disabled} onchange={(ev) => onChange?.(ev.currentTarget.checked)} /><span
    >{label}</span
  ></label
>

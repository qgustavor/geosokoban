<script setup>
defineProps({
  name: { type: String, required: true }
})
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path
      v-if="name === 'undo'"
      d="m8 5-5 5 5 5M3 10h11a6 6 0 0 1 0 12"
      transform="translate(0 -2)"
    />
    <path
      v-else-if="name === 'restart'"
      d="M4 9a8 8 0 1 1-.2 5M4 3v6h6"
    />
    <path
      v-else-if="name === 'hint'"
      d="M9 18h6m-5 3h4M8 13a6 6 0 1 1 8 0l-1 3H9Z"
    />
    <path
      v-else-if="name === 'menu'"
      d="M5 6h14M5 12h14M5 18h14"
    />
    <path
      v-else-if="name === 'zoom-in'"
      d="m21 21-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM11 8v6M8 11h6"
    />
    <path
      v-else-if="name === 'zoom-out'"
      d="m21 21-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8 11h6"
    />
    <path
      v-else-if="name === 'arrow-up-right'"
      d="M5 19 19 5M8 5h11v11"
    />
    <path
      v-else-if="name === 'clock'"
      d="M12 6v6l4 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
    />
    <path
      v-else-if="name === 'shuffle'"
      d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3.5-2 5-5m2-3c1.5-2.5 3-4 5-4h3m-4-4 4 4-4 4"
    />
    <path
      v-else-if="name === 'check'"
      d="m5 12 4 4L19 6"
    />
    <path
      v-else-if="name === 'arrow-left'"
      d="M19 12H5m7-7-7 7 7 7"
    />
    <path
      v-else-if="name === 'arrow-right'"
      d="M5 12h14m-7-7 7 7-7 7"
    />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  width: 24px;
  height: 24px;
  flex: none;
}

svg.inline-icon {
  display: inline-block;
  width: 1em;
  height: 1em;
  vertical-align: -.125em;
}
</style>

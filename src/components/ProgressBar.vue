<script setup>
import { ProgressRoot, ProgressIndicator } from 'reka-ui'
defineProps({ percent: Number })
</script>
<template>
  <ProgressRoot class="meter" as="span" :model-value="percent" aria-label="作答进度">
    <ProgressIndicator as="i" :style="{ width: percent + '%' }" />
  </ProgressRoot>
</template>

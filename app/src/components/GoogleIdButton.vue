<script setup lang="ts">
import { onMounted, onUnmounted, ref, useTemplateRef } from 'vue';
import { drawGoogleButton, googleButtonWanted } from '../google';

/**
 * Google's own button, which hands over an ID token on this page. Where it can't be used
 * (see google.ts) the slot shows instead: the app's button that redirects through Supabase.
 */
const props = defineProps<{ text: 'continue_with' | 'signin' }>();
const emit = defineEmits<{ token: [token: string, nonce: string] }>();

const box = useTemplateRef<HTMLDivElement>('box');
const useFallback = ref(!googleButtonWanted());
let undo = () => {};
let gone = false;

onMounted(async () => {
  if (useFallback.value || !box.value) return;
  try {
    const drawn = await drawGoogleButton(box.value, props.text, (token, nonce) => emit('token', token, nonce));
    if (gone) drawn();
    else undo = drawn;
  } catch {
    useFallback.value = true;
  }
});
onUnmounted(() => {
  gone = true;
  undo();
});
</script>

<template>
  <slot v-if="useFallback" />
  <div v-else ref="box" class="flex min-h-11 w-full justify-center [color-scheme:normal]" />
</template>

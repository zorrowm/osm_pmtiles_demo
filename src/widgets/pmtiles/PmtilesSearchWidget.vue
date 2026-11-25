<script setup lang="ts">
import { shallowRef } from "vue";
import { usePmtilesStore } from "@/stores/modules/pmtiles";
import { sendMapCommand } from "@/events/modules/PmtilesEvent";
import { parseCoordinates } from "./map/validation";
const store = usePmtilesStore();
const coordinates = shallowRef("");
const error = shallowRef("");
function locate() {
  try {
    const parsed = parseCoordinates(coordinates.value);
    error.value = "";
    sendMapCommand({ type: "locate", coordinates: parsed });
  } catch (cause) {
    error.value = (cause as Error).message;
  }
}
</script>

<template>
  <section class="coordinate-panel floating-panel" aria-label="经纬度定位">
    <form @submit.prevent="locate">
      <q-input
        v-model="coordinates"
        dense
        borderless
        placeholder="经度, 纬度"
        aria-label="定位坐标，经度在前纬度在后"
        :disable="!store.mapReady"
        @update:model-value="error = ''"
      >
        <template #prepend><q-icon name="search" size="21px" /></template>
        <template #append
          ><q-btn
            type="submit"
            flat
            dense
            round
            icon="arrow_forward"
            aria-label="定位到坐标"
            :disable="!store.mapReady"
            @click="locate"
        /></template>
      </q-input>
    </form>
    <div v-if="error" class="coordinate-error" role="alert">{{ error }}</div>
  </section>
</template>

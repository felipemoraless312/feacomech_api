<!-- /medicos/municipio/tuxtla-gutierrez -->
<template>
  <MedicoSeccion :key="route.path" :municipio="String(route.params.municipio)" />
</template>

<script setup lang="ts">
const route = useRoute()
</script>

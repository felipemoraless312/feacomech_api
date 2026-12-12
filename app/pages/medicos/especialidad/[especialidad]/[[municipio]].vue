<!-- /medicos/especialidad/dermatologia y /medicos/especialidad/dermatologia/tuxtla-gutierrez -->
<template>
  <MedicoSeccion :key="route.path" :especialidad="String(route.params.especialidad)" :municipio="route.params.municipio ? String(route.params.municipio) : undefined" />
</template>

<script setup lang="ts">
const route = useRoute()
</script>

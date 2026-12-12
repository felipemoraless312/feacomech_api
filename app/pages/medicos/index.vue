<!-- Directorio médico público, pensado desde el paciente:
     - «¿Qué le preocupa?»: el paciente elige lo que siente en sus palabras (manchas en la piel,
       diabetes, dolor de rodilla…) y ve a los médicos que lo atienden, sin saber el nombre de la
       especialidad (shared/necesidades-salud.ts). También puede buscar por nombre, especialidad,
       municipio o cercanía.
     - Pantallas anchas: lista junto al mapa. Pasar el cursor por un médico resalta su pin; tocarlo
       abre la fila con su presentación, lo que atiende, dónde y cuándo, y los botones para pedir
       cita. Tocar un pin abre su fila en la lista.
     - Celular: primero el mapa, con el buscador y los atajos (cerca de mí, filtros, lo que le
       preocupa) flotando encima; debajo, la lista. Tocar un pin muestra al médico al pie del mapa;
       tocar una fila la despliega con los botones para pedir cita.
     - Debajo, lo que ayuda a cuidar la salud y a confiar: cómo prepararse para la consulta, qué
       garantiza un médico colegiado. Cómo se suma un médico al directorio está en /admision. -->
<template>
  <div>
    <!-- Pantallas anchas: banda morada con título, búsqueda y «¿Qué le preocupa?» -->
    <section class="relative isolate hidden overflow-hidden bg-marca-700 text-white lg:block dark:bg-marca-800">
      <div class="trama-calles pointer-events-none absolute inset-0 -z-10 [--trama-foco:85%_40%]" aria-hidden="true" />
      <UContainer class="py-7">
        <nav class="flex items-center gap-1.5 text-[13px] text-white/70" aria-label="Ruta">
          <NuxtLink to="/" class="transition-colors hover:text-white">
            Inicio
          </NuxtLink>
          <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          <span class="font-medium text-white">Directorio médico</span>
        </nav>
        <div class="mt-3 flex items-end justify-between gap-8">
          <div>
            <h1 class="font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance">
              Encuentre a su médico
            </h1>
            <p class="mt-2 max-w-2xl text-[15px] leading-snug text-white/80">
              Médicos de los colegios de Chiapas que atienden en su consultorio. Escríbales por WhatsApp o llámeles para pedir su cita.
            </p>
          </div>
          <p v-if="filtros?.total" class="flex max-w-xs shrink-0 items-start gap-2.5 pb-1 text-sm leading-snug text-white/80">
            <UIcon name="i-lucide-shield-check" class="mt-0.5 size-5 shrink-0 text-acento-300" />
            <span><strong class="font-semibold text-white">{{ filtros.total === 1 ? '1 médico colegiado' : `${filtros.total} médicos colegiados` }}</strong>, con cédula profesional verificada por la Federación.</span>
          </p>
        </div>
        <form class="mt-5 grid grid-cols-[minmax(0,1fr)_15rem_13rem_auto] gap-2 rounded-2xl bg-default p-2 text-default shadow-[0_18px_40px_-16px_rgb(20_8_40/0.6)]" role="search" @submit.prevent>
          <UInput v-model="busqueda" icon="i-lucide-search" size="xl" variant="soft" placeholder="Nombre del médico, especialidad o padecimiento" aria-label="Buscar por nombre, especialidad o padecimiento" class="w-full" />
          <USelectMenu v-model="especialidad" :items="opcionesEspecialidad" value-key="value" size="xl" variant="soft" icon="i-lucide-stethoscope" :search-input="{ placeholder: 'Buscar especialidad…' }" aria-label="Especialidad" class="w-full" />
          <USelectMenu v-model="municipio" :items="opcionesMunicipio" value-key="value" size="xl" variant="soft" icon="i-lucide-map-pin" :search-input="{ placeholder: 'Buscar municipio…' }" aria-label="Municipio" class="w-full" />
          <UButton :label="yo ? 'Actualizar ubicación' : 'Cerca de mí'" icon="i-lucide-locate-fixed" size="xl" :loading="localizando" class="justify-center" @click="usarMiUbicacion" />
        </form>

        <!-- ¿Qué le preocupa? -->
        <div v-if="filtros?.necesidades.length" class="mt-5 flex items-start gap-4">
          <p id="preocupa" class="shrink-0 pt-1.5 font-display text-[15px] font-semibold">
            ¿Qué le preocupa?
          </p>
          <div class="flex flex-wrap gap-2" role="group" aria-labelledby="preocupa">
            <button
              v-for="n in filtros.necesidades"
              :key="n.id"
              type="button"
              class="necesidad"
              :class="{ 'necesidad-activa': necesidad === n.id }"
              :aria-pressed="necesidad === n.id"
              @click="elegirNecesidad(n.id)"
            >
              <UIcon :name="n.icono" class="size-4 shrink-0" />
              {{ n.texto }}
              <UIcon v-if="necesidad === n.id" name="i-lucide-x" class="size-3.5 shrink-0" aria-label="Quitar" />
            </button>
          </div>
        </div>
      </UContainer>
    </section>
    <!-- Celular: el mapa es lo primero, con el buscador encima (ver la zona del mapa) -->
    <h1 class="sr-only lg:hidden">
      Directorio médico: encuentre a su médico
    </h1>

    <UContainer class="space-y-4 pb-12 lg:py-6">
      <!-- Estado de la búsqueda (pantallas anchas; en el celular va bajo el mapa) -->
      <div class="hidden flex-wrap items-center gap-2 text-sm lg:flex">
        <p class="text-muted" aria-live="polite">
          <strong class="font-semibold text-highlighted">{{ conteo.cuantos }}</strong>{{ conteo.resto }}
        </p>
        <UBadge v-if="yo" color="info" variant="soft" icon="i-lucide-navigation" class="hidden gap-1.5 lg:inline-flex">
          {{ origen === 'gps' ? 'Cerca de usted' : 'Cerca del punto marcado' }}
          <button type="button" class="ml-0.5 rounded hover:bg-info/20" aria-label="Quitar ubicación" @click="yo = null">
            <UIcon name="i-lucide-x" class="size-3.5" />
          </button>
        </UBadge>
        <UButton v-if="hayFiltros" label="Quitar filtros" icon="i-lucide-x" color="neutral" variant="ghost" size="xs" @click="limpiar" />
      </div>

      <div ref="zona" class="grid grid-cols-1 scroll-mt-[var(--ui-header-height)] lg:scroll-mt-24 gap-4 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] xl:gap-5 2xl:grid-cols-[minmax(0,40rem)_minmax(0,1fr)]">
        <!-- Lista -->
        <div ref="lista" class="lg:h-[calc(100vh-9rem)] lg:min-h-[32rem] lg:overflow-y-auto lg:pr-1">
          <!-- Celular: cuántos hay, justo bajo el mapa -->
          <div class="mb-2 flex items-center justify-between gap-3 text-sm lg:hidden" aria-live="polite">
            <p class="min-w-0 text-muted">
              <strong class="font-semibold text-highlighted">{{ conteo.cuantos }}</strong>{{ conteo.resto }}
            </p>
            <button v-if="hayFiltros || yo" type="button" class="shrink-0 font-medium text-primary" @click="limpiar(); yo = null">
              Quitar filtros
            </button>
          </div>
          <!-- Invitación a usar la ubicación (pantallas anchas; en el celular es el primer filtro) -->
          <button v-if="!yo" type="button" class="group mb-3 hidden w-full items-center gap-3 rounded-xl border-l-[3px] border-acento-500 bg-marca-50 px-4 py-3 text-left transition-colors hover:bg-marca-100 lg:flex dark:bg-white/5 dark:hover:bg-white/10" @click="usarMiUbicacion">
            <UIcon name="i-lucide-locate-fixed" class="size-5 shrink-0 text-marca-700 dark:text-marca-300" />
            <span class="min-w-0 flex-1 text-sm">
              <span class="block font-semibold text-highlighted">¿Quién atiende cerca de usted?</span>
              <span class="block text-toned">Use su ubicación o toque el mapa en su zona. No se guarda.</span>
            </span>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-marca-500 transition-transform group-hover:translate-x-0.5" />
          </button>

          <div v-if="status !== 'pending' && !resultado?.datos.length" class="rounded-2xl border border-dashed border-marca-200 px-6 py-10 text-center dark:border-white/15">
            <UIcon name="i-lucide-stethoscope" class="mx-auto size-8 text-marca-400" />
            <p class="mt-3 font-display text-lg font-semibold text-highlighted">
              {{ hayFiltros ? 'Aún no hay un médico con esta búsqueda' : 'El directorio médico se está integrando' }}
            </p>
            <p class="mx-auto mt-1 max-w-sm text-sm text-muted">
              {{ hayFiltros ? 'Pruebe otra zona o quite un filtro. Si no encuentra la especialidad que necesita, escríbanos y le orientamos.' : 'Los médicos de los colegios afiliados se suman al publicar su ficha.' }}
            </p>
            <div v-if="hayFiltros" class="mt-4 flex justify-center gap-2">
              <UButton label="Quitar filtros" color="neutral" variant="outline" @click="limpiar" />
              <UButton to="/contacto" label="Escribir a la Federación" variant="soft" />
            </div>
          </div>

          <ul v-else class="-mx-4 divide-y divide-default border-y border-default bg-default sm:mx-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-tarjeta">
            <li
              v-for="m in resultado?.datos"
              :key="m.slug"
              :data-medico="m.slug"
              class="fila relative cursor-pointer transition-colors"
              :class="seleccionado === m.slug ? 'fila-abierta bg-marca-50/70 dark:bg-white/5' : 'lg:hover:bg-elevated/60'"
              @click="alternarFila(m.slug)"
              @mouseenter="resaltado = m.slug"
              @mouseleave="resaltado = null"
            >
              <div class="flex items-center gap-3 px-4 py-3">
                <MedicoFila :m="m" :abierta="seleccionado === m.slug" />
              </div>

              <!-- Fila abierta: lo que el paciente necesita para decidir y pedir cita -->
              <Transition name="abrir">
                <div v-if="seleccionado === m.slug" class="cursor-default space-y-4 px-4 pb-5 lg:pl-[4.75rem]" @click.stop>
                  <p v-if="m.presentacion" class="text-sm leading-relaxed text-toned max-sm:line-clamp-3">
                    {{ m.presentacion }}
                  </p>
                  <div v-if="m.servicios.length">
                    <p class="text-xs font-medium text-muted">
                      Atiende
                    </p>
                    <ul class="mt-1.5 flex flex-wrap gap-1.5">
                      <li v-for="s in m.servicios" :key="s" class="rounded-md bg-default px-2 py-1 text-xs text-highlighted ring-1 ring-default">
                        {{ s }}
                      </li>
                      <li v-if="m.totalServicios > m.servicios.length" class="px-1 py-1 text-xs text-muted">
                        y {{ m.totalServicios - m.servicios.length }} más
                      </li>
                    </ul>
                  </div>
                  <dl v-if="m.consultorio" class="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    <div class="flex gap-2">
                      <UIcon name="i-lucide-map-pin" class="mt-0.5 size-4 shrink-0 text-marca-500" />
                      <div>
                        <dt class="sr-only">
                          Consultorio
                        </dt>
                        <dd class="text-highlighted">
                          <span v-if="m.consultorio.nombre" class="block font-medium">{{ m.consultorio.nombre }}</span>
                          <span class="block text-toned">{{ [m.consultorio.direccion, m.consultorio.municipio].filter(Boolean).join(', ') }}</span>
                        </dd>
                      </div>
                    </div>
                    <div v-if="m.consultorio.horario" class="flex gap-2">
                      <UIcon name="i-lucide-clock" class="mt-0.5 size-4 shrink-0 text-marca-500" />
                      <div>
                        <dt class="sr-only">
                          Horario
                        </dt>
                        <dd class="whitespace-pre-line text-toned">
                          {{ m.consultorio.horario }}
                        </dd>
                      </div>
                    </div>
                  </dl>
                  <div class="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <UButton v-if="m.whatsapp" :to="enlaceWhatsapp(m.whatsapp, MENSAJE_CITA)" target="_blank" label="Pedir cita por WhatsApp" icon="i-lucide-message-circle" color="success" class="justify-center max-sm:py-2.5" />
                    <UButton v-if="m.telefono" :to="enlaceTelefono(m.telefono)" :label="`Llamar al ${m.telefono}`" icon="i-lucide-phone" color="neutral" :variant="m.whatsapp ? 'outline' : 'solid'" class="justify-center max-sm:py-2.5" />
                    <UButton v-if="m.sitioWeb" :to="m.sitioWeb" target="_blank" label="Sitio web" icon="i-lucide-globe" color="neutral" variant="ghost" class="justify-center" />
                    <UButton :to="`/medicos/${m.slug}`" label="Ver ficha completa" trailing-icon="i-lucide-arrow-right" variant="ghost" class="justify-center" />
                  </div>
                </div>
              </Transition>
            </li>
          </ul>

          <div v-if="(resultado?.total ?? 0) > POR_PAGINA" class="flex justify-center pt-4">
            <UPagination v-model:page="numeroPagina" :total="resultado?.total ?? 0" :items-per-page="POR_PAGINA" size="sm" />
          </div>

          <p v-if="sinUbicacion" class="pt-3 text-xs text-dimmed">
            {{ sinUbicacion === 1 ? 'Un médico aún no marca' : `${sinUbicacion} médicos aún no marcan` }} su consultorio en el mapa; aparecen al final de la lista.
          </p>
        </div>

        <!-- Mapa. En el celular es lo primero y lleva encima el buscador y los atajos: buscar,
             cercanía, lo que le preocupa y filtros, todo sin salir del mapa. -->
        <div class="relative -mx-4 h-[56svh] min-h-[22rem] overflow-hidden max-lg:order-first sm:mx-0 sm:rounded-2xl sm:border sm:border-marca-200 sm:shadow-flotante dark:border-white/10 lg:sticky lg:top-24 lg:h-[calc(100vh-9rem)] lg:min-h-[32rem]">
          <ClientOnly>
            <MapaMedicos
              :puntos="resultado?.puntos ?? []"
              :yo="yo"
              :seleccionado="seleccionado"
              :resaltado="resaltado ?? (pantallaAncha ? null : seleccionado)"
              permitir-zona
              :globos="pantallaAncha"
              class="permitir-zona mapa-directorio"
              @zona="marcarZona"
              @seleccionar="abrirDesdeMapa"
            />
            <template #fallback>
              <div class="flex size-full items-center justify-center bg-elevated text-muted">
                <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin" />
              </div>
            </template>
          </ClientOnly>
          <p class="pointer-events-none absolute inset-x-0 bottom-3 z-[500] mx-auto hidden w-fit rounded-full bg-default/90 px-3 py-1.5 text-xs text-toned shadow ring-1 ring-default lg:block">
            Toque un médico o una zona del mapa
          </p>

          <!-- Celular: buscador y atajos flotando sobre el mapa -->
          <div class="pointer-events-none absolute inset-x-0 top-0 z-[600] space-y-2 bg-gradient-to-b from-black/25 to-transparent px-3 pt-3 pb-6 lg:hidden">
            <form class="pointer-events-auto" role="search" @submit.prevent="($event.target as HTMLFormElement).querySelector('input')?.blur()">
              <UInput v-model="busqueda" icon="i-lucide-search" size="lg" variant="none" placeholder="Médico, especialidad o padecimiento" aria-label="Buscar por nombre, especialidad o padecimiento" class="w-full" :ui="{ base: 'rounded-full bg-default text-default shadow-flotante ring-1 ring-black/5' }">
                <template v-if="busqueda" #trailing>
                  <UButton icon="i-lucide-x" color="neutral" variant="link" size="sm" aria-label="Borrar búsqueda" @click="busqueda = ''" />
                </template>
              </UInput>
            </form>
            <div class="pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none]" role="group" aria-label="Atajos de búsqueda">
              <button type="button" class="atajo" :class="{ 'atajo-activo': yo }" :aria-pressed="!!yo" @click="yo ? (yo = null) : usarMiUbicacion()">
                <UIcon :name="localizando ? 'i-lucide-loader-circle' : 'i-lucide-locate-fixed'" class="size-3.5" :class="{ 'animate-spin': localizando }" />
                {{ yo && origen === 'mapa' ? 'Zona marcada' : 'Cerca de mí' }}<UIcon v-if="yo" name="i-lucide-x" class="size-3" />
              </button>
              <button type="button" class="atajo" :class="{ 'atajo-activo': filtrosDelPanel }" @click="abiertoFiltros = true">
                <UIcon name="i-lucide-sliders-horizontal" class="size-3.5" />Filtros<span v-if="filtrosDelPanel" class="tabular-nums">({{ filtrosDelPanel }})</span>
              </button>
              <button
                v-for="n in necesidadesCelular"
                :key="n.id"
                type="button"
                class="atajo"
                :class="{ 'atajo-activo': necesidad === n.id }"
                :aria-pressed="necesidad === n.id"
                :aria-label="n.texto"
                @click="elegirNecesidad(n.id)"
              >
                <UIcon :name="n.icono" class="size-3.5" />{{ n.corto }}<UIcon v-if="necesidad === n.id" name="i-lucide-x" class="size-3" />
              </button>
            </div>
          </div>

          <!-- Celular: el médico del pin tocado, en una tarjeta compacta al pie del mapa -->
          <Transition name="subir">
            <div v-if="medicoDelPin" class="absolute inset-x-3 bottom-3 z-[600] rounded-2xl bg-default shadow-flotante ring-1 ring-default lg:hidden">
              <div class="relative flex items-center gap-3 px-3 py-2.5">
                <MedicoFila :m="medicoDelPin" enlace-completo nivel="h3" />
              </div>
              <button type="button" class="absolute -top-2 -right-1.5 z-20 grid size-7 place-items-center rounded-full bg-default text-muted shadow ring-1 ring-default" aria-label="Cerrar" @click="seleccionado = null">
                <UIcon name="i-lucide-x" class="size-4" />
              </button>
            </div>
          </Transition>
        </div>
      </div>

      <!-- Cuidar la salud y confiar: cómo prepararse y qué garantiza un médico colegiado -->
      <section class="grid gap-x-12 gap-y-10 border-t border-default pt-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start" aria-labelledby="antes-consulta">
        <div>
          <h2 id="antes-consulta" class="font-display text-2xl font-semibold tracking-tight text-highlighted">
            Antes de su consulta
          </h2>
          <p class="mt-1 max-w-[60ch] text-[15px] text-muted">
            Unos minutos de preparación ayudan a que su médico entienda mejor lo que le pasa y aproveche el tiempo de la consulta.
          </p>
          <ul class="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            <li v-for="c in CONSEJOS" :key="c.titulo" class="flex gap-3.5">
              <span class="grid size-10 shrink-0 place-items-center rounded-full bg-marca-100 text-marca-700 dark:bg-white/10 dark:text-marca-200">
                <UIcon :name="c.icono" class="size-5" />
              </span>
              <div>
                <p class="font-semibold text-highlighted">
                  {{ c.titulo }}
                </p>
                <p class="mt-0.5 text-sm leading-relaxed text-muted">
                  {{ c.texto }}
                </p>
              </div>
            </li>
          </ul>
        </div>

        <aside class="relative isolate overflow-hidden rounded-2xl bg-marca-800 p-7 text-white sm:p-8 dark:bg-marca-900">
          <MarcaRed class="pointer-events-none absolute -right-20 -bottom-24 -z-10 size-72 text-white/10" />
          <UIcon name="i-lucide-shield-check" class="size-7 text-acento-300" />
          <h2 class="mt-3 font-display text-xl font-semibold leading-snug">
            Qué significa que su médico sea colegiado
          </h2>
          <ul class="mt-4 space-y-2.5 text-[15px] leading-snug text-white/85">
            <li v-for="g in GARANTIAS" :key="g" class="flex gap-2.5">
              <UIcon name="i-lucide-check" class="mt-0.5 size-4 shrink-0 text-acento-300" />
              {{ g }}
            </li>
          </ul>
          <p class="mt-6 flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 text-sm">
            <UIcon name="i-lucide-siren" class="size-5 shrink-0 text-acento-300" />
            <span>Si es una urgencia, no espere una cita: llame al <a href="tel:911" class="font-semibold text-white underline underline-offset-2">911</a>.</span>
          </p>
        </aside>
      </section>

      <!-- Páginas por especialidad y por municipio: atajos para el paciente y entrada para buscadores -->
      <nav v-if="filtros?.especialidades.length" class="grid gap-x-12 gap-y-6 border-t border-default pt-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" aria-label="Médicos por especialidad y municipio">
        <div>
          <h2 class="font-display text-lg font-semibold text-highlighted">
            Médicos por especialidad
          </h2>
          <ul class="mt-3 columns-2 gap-x-8 text-[15px] sm:columns-3">
            <li v-for="e in filtros.especialidades" :key="e.id" class="break-inside-avoid py-1">
              <NuxtLink :to="`/medicos/especialidad/${e.slug}`" class="text-toned underline-offset-4 hover:text-primary hover:underline">
                {{ e.nombre }}
              </NuxtLink>
              <span class="ml-1.5 text-xs tabular-nums text-dimmed">{{ e.total }}</span>
            </li>
          </ul>
        </div>
        <div>
          <h2 class="font-display text-lg font-semibold text-highlighted">
            Médicos por municipio
          </h2>
          <ul class="mt-3 columns-2 gap-x-8 text-[15px]">
            <li v-for="mu in filtros.municipios" :key="mu.id" class="break-inside-avoid py-1">
              <NuxtLink :to="`/medicos/municipio/${mu.slug}`" class="text-toned underline-offset-4 hover:text-primary hover:underline">
                {{ mu.nombre }}
              </NuxtLink>
              <span class="ml-1.5 text-xs tabular-nums text-dimmed">{{ mu.total }}</span>
            </li>
          </ul>
        </div>
      </nav>

      <p class="mx-auto max-w-3xl pt-4 text-center text-xs text-dimmed">
        La Federación verifica la cédula profesional y la afiliación de cada médico; consultorios, horarios y servicios los captura el propio médico.
        Este directorio no sustituye una valoración médica.
      </p>
    </UContainer>

    <!-- Celular: filtros en hoja inferior -->
    <UDrawer v-model:open="abiertoFiltros" title="Filtros" description="Lo que le preocupa, especialidad y municipio" :ui="{ body: 'space-y-4' }">
      <template #body>
        <div v-if="filtros?.necesidades.length">
          <p class="mb-2 text-[13px] font-medium text-muted">
            ¿Qué le preocupa?
          </p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="n in filtros.necesidades"
              :key="n.id"
              type="button"
              class="necesidad necesidad-clara"
              :class="{ 'necesidad-activa': necesidad === n.id }"
              :aria-pressed="necesidad === n.id"
              @click="elegirNecesidad(n.id)"
            >
              <UIcon :name="n.icono" class="size-4 shrink-0" />{{ n.texto }}
            </button>
          </div>
        </div>
        <UFormField label="Especialidad">
          <USelectMenu v-model="especialidad" :items="opcionesEspecialidad" value-key="value" size="xl" icon="i-lucide-stethoscope" :search-input="{ placeholder: 'Buscar especialidad…' }" class="w-full" />
        </UFormField>
        <UFormField label="Municipio">
          <USelectMenu v-model="municipio" :items="opcionesMunicipio" value-key="value" size="xl" icon="i-lucide-map-pin" :search-input="{ placeholder: 'Buscar municipio…' }" class="w-full" />
        </UFormField>
        <div class="grid grid-cols-2 gap-2 pt-2">
          <UButton label="Quitar filtros" color="neutral" variant="outline" size="lg" block :disabled="!filtrosActivos" @click="especialidad = TODOS; municipio = TODOS; necesidad = ''" />
          <UButton :label="`Ver ${resultado?.total ?? 0} médicos`" size="lg" block @click="abiertoFiltros = false" />
        </div>
      </template>
    </UDrawer>
  </div>
</template>

<script setup lang="ts">
import { refDebounced, useMediaQuery } from '@vueuse/core'
import { enlaceTelefono, enlaceWhatsapp } from '#shared/schemas/directorio-medico'
import { necesidadPorId } from '#shared/necesidades-salud'
import type { BusquedaMedicosDto, FiltrosDirectorioDto } from '~~/server/services/directorio-medico'

useSeoMeta({
  title: 'Directorio médico',
  description: 'Encuentre médicos colegiados en Chiapas por lo que le preocupa, por especialidad o cerca de usted: cédula verificada por la FEACOMECH, consultorio, horario y contacto directo por WhatsApp o teléfono.',
})

const POR_PAGINA = 20
const TODOS = '__todos__'
const MENSAJE_CITA = 'Hola, vi su ficha en el directorio médico de la FEACOMECH y quisiera solicitar una cita.'

const CONSEJOS = [
  { icono: 'i-lucide-notebook-pen', titulo: 'Anote qué siente y desde cuándo', texto: 'Qué le molesta, cuándo empezó, qué lo mejora o lo empeora. En la consulta es fácil olvidarlo.' },
  { icono: 'i-lucide-pill', titulo: 'Lleve la lista de sus medicamentos', texto: 'Con la dosis, incluidas vitaminas, suplementos y remedios naturales.' },
  { icono: 'i-lucide-folder-open', titulo: 'Junte sus estudios y recetas', texto: 'Análisis de laboratorio, radiografías o notas de otros médicos, aunque sean de hace tiempo.' },
  { icono: 'i-lucide-message-circle-question', titulo: 'Pregunte al pedir su cita', texto: 'El costo de la consulta, las formas de pago y si atiende con cita o por orden de llegada.' },
]
const GARANTIAS = [
  'La Federación verificó su cédula profesional ante la autoridad educativa.',
  'Pertenece a un colegio médico de Chiapas, comprometido con la ética profesional.',
  'Participa en la actualización académica que promueven los colegios y la Federación.',
]

const route = useRoute()
const router = useRouter()
const toast = useToast()
const texto = (v: unknown) => (typeof v === 'string' ? v : '')

// Lo que le preocupa, especialidad, texto y municipio viven en la URL (se pueden compartir); la
// ubicación del paciente no: sólo se usa para esta búsqueda y no se guarda.
const busqueda = ref(texto(route.query.q))
const q = refDebounced(busqueda, 350)
const necesidad = ref(texto(route.query.necesidad))
const especialidad = ref(texto(route.query.especialidad) || TODOS)
const municipio = ref(texto(route.query.municipio) || TODOS)
const numeroPagina = ref(1)
const yo = ref<[number, number] | null>(null)
const origen = ref<'gps' | 'mapa'>('gps')
const seleccionado = ref<string | null>(null)
const resaltado = ref<string | null>(null)
const abiertoFiltros = ref(false)

const necesidadElegida = computed(() => necesidadPorId(necesidad.value))
/** En los atajos sobre el mapa (celular) la elegida va primero, para verla sin desplazar. */
const necesidadesCelular = computed(() => [...(filtros.value?.necesidades ?? [])].sort((a, b) => Number(b.id === necesidad.value) - Number(a.id === necesidad.value)))
/** Lo que le preocupa y la especialidad se excluyen: elegir uno quita el otro. */
function elegirNecesidad(id: string) {
  necesidad.value = necesidad.value === id ? '' : id
  if (necesidad.value) especialidad.value = TODOS
}
watch(especialidad, (e) => {
  if (e !== TODOS) necesidad.value = ''
})

watch([q, necesidad, especialidad, municipio, yo], () => {
  numeroPagina.value = 1
  seleccionado.value = null
})
watch([q, necesidad, especialidad, municipio], () => {
  router.replace({
    query: {
      q: q.value || undefined,
      necesidad: necesidad.value || undefined,
      especialidad: especialidad.value === TODOS ? undefined : especialidad.value,
      municipio: municipio.value === TODOS ? undefined : municipio.value,
    },
  })
})

const hayFiltros = computed(() => !!q.value || !!necesidad.value || especialidad.value !== TODOS || municipio.value !== TODOS)
const filtrosActivos = computed(() => Number(!!necesidad.value) + Number(especialidad.value !== TODOS) + Number(municipio.value !== TODOS))
/** Especialidad y municipio (lo que sólo se elige en el panel de filtros; «lo que le preocupa» ya se ve en su atajo). */
const filtrosDelPanel = computed(() => Number(especialidad.value !== TODOS) + Number(municipio.value !== TODOS))
function limpiar() {
  busqueda.value = ''
  necesidad.value = ''
  especialidad.value = TODOS
  municipio.value = TODOS
}

const { data: filtros } = await useFetch<FiltrosDirectorioDto>('/api/publico/medicos/filtros')
const opcionesEspecialidad = computed(() => [
  { label: 'Todas las especialidades', value: TODOS },
  ...(filtros.value?.especialidades ?? []).map(e => ({ label: e.nombre, value: e.id, suffix: String(e.total) })),
])
const opcionesMunicipio = computed(() => [
  { label: 'Todos los municipios', value: TODOS },
  ...(filtros.value?.municipios ?? []).map(m => ({ label: m.nombre, value: m.id, suffix: String(m.total) })),
])

const { data: resultado, status } = await useFetch<BusquedaMedicosDto>('/api/publico/medicos', {
  query: computed(() => ({
    q: q.value || undefined,
    necesidad: necesidad.value || undefined,
    especialidadId: especialidad.value === TODOS ? undefined : especialidad.value,
    municipioId: municipio.value === TODOS ? undefined : municipio.value,
    lat: yo.value?.[0].toFixed(5),
    lng: yo.value?.[1].toFixed(5),
    pagina: numeroPagina.value,
    porPagina: POR_PAGINA,
  })),
})
const sinUbicacion = computed(() => {
  const r = resultado.value
  if (!r || !yo.value) return 0
  return r.datos.filter(m => !m.cercano).length
})

// -- Ubicación ------------------------------------------------------------------------------
// El navegador sólo entrega la ubicación en conexiones seguras (https, o localhost en la misma
// computadora); por eso se distingue cada caso para decirle al visitante qué hacer.
const localizando = ref(false)
const avisoUbicacion = (title: string, description: string) =>
  toast.add({ title, description, color: 'warning', icon: 'i-lucide-map-pin-off', duration: 8000 })

function usarMiUbicacion() {
  if (!window.isSecureContext) {
    avisoUbicacion('La ubicación necesita una conexión segura', 'Su navegador sólo comparte la ubicación en sitios con https. Mientras tanto, toque el mapa en la zona que le interesa.')
    irAResultados()
    return
  }
  if (!navigator.geolocation) {
    avisoUbicacion('Su navegador no permite obtener la ubicación', 'Toque el mapa en la zona que le interesa.')
    return
  }
  localizando.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      localizando.value = false
      origen.value = 'gps'
      yo.value = [pos.coords.latitude, pos.coords.longitude]
    },
    (error) => {
      localizando.value = false
      if (error.code === error.PERMISSION_DENIED) {
        avisoUbicacion('Permiso de ubicación desactivado', 'Actívelo para este sitio en la configuración del navegador (el candado junto a la dirección) o toque el mapa en su zona.')
      }
      else if (error.code === error.TIMEOUT) {
        avisoUbicacion('La ubicación tardó demasiado', 'Inténtelo de nuevo con el GPS encendido o toque el mapa en su zona.')
      }
      else {
        avisoUbicacion('No se pudo determinar su ubicación', 'Revise que el GPS del teléfono esté encendido o toque el mapa en su zona.')
      }
    },
    { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
  )
}
// Desde el inicio («Cerca de mí»): se pide la ubicación al llegar y se limpia el parámetro.
onMounted(() => {
  if (route.query.cerca === undefined) return
  router.replace({ query: { ...route.query, cerca: undefined } })
  usarMiUbicacion()
})
function marcarZona(p: [number, number]) {
  origen.value = 'mapa'
  yo.value = p
}

// -- Lista y mapa ---------------------------------------------------------------------------
const pantallaAncha = useMediaQuery('(min-width: 1024px)')
const esCelular = () => import.meta.client && !pantallaAncha.value
/** Tocar la fila la abre (presentación, qué atiende, dónde y botones para pedir cita) y la señala
 *  en el mapa; otra vez, la cierra. */
const lista = ref<HTMLElement>()
const filaEnVista = (slug: string, block: ScrollLogicalPosition) =>
  lista.value?.querySelector(`[data-medico="${CSS.escape(slug)}"]`)?.scrollIntoView({ behavior: 'smooth', block })
async function alternarFila(slug: string) {
  seleccionado.value = seleccionado.value === slug ? null : slug
  desdeMapa.value = false
  if (!seleccionado.value || !esCelular()) return
  await nextTick()
  filaEnVista(slug, 'nearest')
}
/** Tocar un pin: en pantallas anchas abre su fila en la lista; en el celular, una tarjeta sobre el mapa. */
async function abrirDesdeMapa(slug: string) {
  seleccionado.value = slug
  desdeMapa.value = true
  if (esCelular()) return
  await nextTick()
  filaEnVista(slug, 'nearest')
}
/** Celular: el médico del pin tocado, en una tarjeta al pie del mapa (no si se abrió desde la lista). */
const desdeMapa = ref(false)
const medicoDelPin = computed(() => (desdeMapa.value && seleccionado.value ? resultado.value?.datos.find(m => m.slug === seleccionado.value) ?? null : null))
watch(seleccionado, (s) => {
  if (!s) desdeMapa.value = false
})

/** Cuántos médicos hay y con qué criterio, en palabras («3 médicos atienden piel y cabello…»). */
const conteo = computed(() => {
  if (status.value === 'pending' && !resultado.value) return { cuantos: 'Buscando…', resto: '' }
  const total = resultado.value?.total ?? 0
  const cerca = yo.value ? ', del más cercano al más lejano' : ''
  const n = necesidadElegida.value
  const resto = n
    ? ` ${total === 1 ? 'atiende' : 'atienden'} ${n.texto.charAt(0).toLowerCase()}${n.texto.slice(1)}${cerca}`
    : cerca || (hayFiltros.value ? ' coinciden' : ' en el directorio')
  return { cuantos: total === 1 ? '1 médico' : `${total} médicos`, resto }
})

// Si la ubicación no está disponible, se sube al mapa para que el paciente toque su zona.
const zona = ref<HTMLElement>()
async function irAResultados() {
  await nextTick()
  if (zona.value && zona.value.getBoundingClientRect().top < 0) zona.value.scrollIntoView({ behavior: 'smooth' })
}
</script>

<style scoped>
/* «¿Qué le preocupa?»: sobre la banda morada, translúcidos; el elegido, en cobre. */
.necesidad {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border-radius: 9999px;
  padding: 0.45rem 0.95rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: white;
  background: rgb(255 255 255 / 0.1);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.22);
  transition: background-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
}
.necesidad:hover { background: rgb(255 255 255 / 0.2); }
.necesidad:active { transform: scale(0.97); }
.necesidad:focus-visible { outline: 2px solid white; outline-offset: 2px; }
/* En la hoja de filtros del celular (fondo claro). */
.necesidad-clara { color: var(--ui-text-highlighted); background: var(--ui-bg-elevated); box-shadow: none; }
.necesidad-clara:hover { background: var(--color-marca-100); }
.necesidad-activa, .necesidad-activa:hover { background: var(--color-acento-500); color: white; box-shadow: 0 6px 16px -6px rgb(200 90 30 / 0.7); }

/* Atajos sobre el mapa del celular: pastillas blancas legibles sobre cualquier zona del mapa;
   la activa, en cobre. */
.atajo {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.3rem;
  border-radius: 9999px;
  padding: 0.35rem 0.7rem;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
  color: var(--color-marca-800);
  background: var(--ui-bg);
  box-shadow: 0 2px 8px -2px rgb(30 10 50 / 0.35), inset 0 0 0 1px rgb(0 0 0 / 0.05);
  transition: background-color 150ms ease, color 150ms ease, transform 150ms ease;
}
.atajo:active { transform: scale(0.96); }
.atajo-activo { background: var(--color-acento-500); color: white; }
:root.dark .atajo:not(.atajo-activo) { color: var(--ui-text-highlighted); }

/* En el celular el mapa se acerca con los dedos: sin botones de zoom bajo el buscador. */
@media (max-width: 1023px) {
  .mapa-directorio :deep(.leaflet-control-zoom) { display: none; }
}

.fila:active { background: var(--ui-bg-elevated); }
/* Fila abierta: filete cobre a la izquierda para ubicarla al recorrer la lista. */
.fila-abierta { box-shadow: inset 3px 0 0 var(--color-acento-500); }

/* Abrir la fila: aparece desde arriba, sin saltos. */
.abrir-enter-active { transition: opacity 220ms var(--curva-salida), transform 220ms var(--curva-salida); }
.abrir-enter-from { opacity: 0; transform: translateY(-6px); }
/* Tarjeta del pin y botón flotante: suben desde abajo. */
.subir-enter-active, .subir-leave-active { transition: opacity 200ms var(--curva-salida), transform 200ms var(--curva-salida); }
.subir-enter-from, .subir-leave-to { opacity: 0; transform: translateY(12px); }
@media (prefers-reduced-motion: reduce) {
  .abrir-enter-active, .subir-enter-active, .subir-leave-active { transition: none; }
}
</style>

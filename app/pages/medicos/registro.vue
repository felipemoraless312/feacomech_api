<!-- Registro en el directorio médico: enlace público para que cada médico capture sus datos.
     Seis pasos cortos (sus datos, profesión, trabajo, consultorio, servicios, datos fiscales),
     validados paso a paso. El avance se guarda en el navegador para retomarlo. La Federación
     revisa la solicitud antes de publicar la ficha; los datos fiscales nunca se publican. -->
<template>
  <div class="relative bg-[#f6f3fa] pb-24 dark:bg-marca-950 lg:pb-16">
    <!-- Banda morada del directorio -->
    <section class="relative isolate overflow-hidden bg-marca-700 text-white dark:bg-marca-800">
      <div class="trama-calles pointer-events-none absolute inset-0 -z-10 [--trama-foco:80%_30%]" aria-hidden="true" />
      <UContainer class="pt-7 pb-28 sm:pt-10 lg:pb-36">
        <nav class="flex items-center gap-1.5 text-[13px] text-white/70" aria-label="Ruta">
          <NuxtLink to="/" class="hover:text-white">
            Inicio
          </NuxtLink>
          <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          <NuxtLink to="/medicos" class="hover:text-white">
            Directorio médico
          </NuxtLink>
          <UIcon name="i-lucide-chevron-right" class="size-3.5" />
          <span class="font-medium text-white">Registro</span>
        </nav>
        <h1 class="mt-4 max-w-3xl font-display text-[2rem] font-bold leading-[1.05] tracking-tight text-balance sm:text-5xl">
          Aparezca en el directorio médico de Chiapas
        </h1>
        <p class="mt-3 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
          Sus pacientes lo encontrarán por especialidad y cercanía, con su consultorio en el mapa y contacto directo.
        </p>
        <ul class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
          <li class="flex items-center gap-2">
            <UIcon name="i-lucide-badge-check" class="size-4 text-acento-300" />Para médicos colegiados, sin costo
          </li>
          <li class="flex items-center gap-2">
            <UIcon name="i-lucide-clock" class="size-4 text-acento-300" />Unos 5 minutos
          </li>
          <li class="flex items-center gap-2">
            <UIcon name="i-lucide-shield-check" class="size-4 text-acento-300" />La Federación revisa sus datos antes de publicarlos
          </li>
        </ul>
      </UContainer>
    </section>

    <UContainer class="relative -mt-20 lg:-mt-24">
      <!-- Enviado -->
      <div v-if="enviado" class="mx-auto max-w-2xl rounded-3xl bg-default p-8 text-center shadow-[0_30px_60px_-30px_rgb(40_20_70/0.45)] ring-1 ring-default sm:p-12">
        <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-success/10">
          <UIcon name="i-lucide-circle-check-big" class="size-9 text-success" />
        </div>
        <h2 class="mt-5 font-display text-3xl font-bold tracking-tight text-highlighted">
          Recibimos sus datos, {{ form.titulo }} {{ form.apellidoPaterno }}
        </h2>
        <p class="mx-auto mt-3 max-w-md leading-relaxed text-toned">
          La Federación revisará su cédula y su información. Cuando su ficha esté publicada aparecerá en el directorio médico; si falta algo, le escribiremos a <strong class="text-highlighted">{{ form.correo }}</strong>.
        </p>
        <div class="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <UButton to="/medicos" label="Ver el directorio médico" size="lg" icon="i-lucide-map" />
          <UButton to="/" label="Ir al inicio" size="lg" color="neutral" variant="soft" />
        </div>
      </div>

      <div v-else class="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
        <!-- Pasos (pantallas anchas) -->
        <aside class="hidden lg:block">
          <ol class="sticky top-[calc(var(--ui-header-height)+1.5rem)] space-y-1 rounded-3xl bg-default p-3 shadow-[0_24px_48px_-28px_rgb(40_20_70/0.45)] ring-1 ring-default">
            <li v-for="(p, i) in PASOS" :key="p.id">
              <button
                type="button"
                class="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors disabled:cursor-default"
                :class="i === paso ? 'bg-marca-50 dark:bg-white/5' : i <= alcanzado ? 'hover:bg-elevated' : ''"
                :disabled="i > alcanzado"
                :aria-current="i === paso ? 'step' : undefined"
                @click="irA(i)"
              >
                <span
                  class="flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                  :class="i < paso || (i <= alcanzado && i !== paso && completos.has(i)) ? 'bg-marca-700 text-white' : i === paso ? 'bg-white text-marca-700 ring-2 ring-marca-600 dark:bg-transparent dark:text-white' : 'bg-elevated text-dimmed'"
                >
                  <UIcon v-if="completos.has(i) && i !== paso" name="i-lucide-check" class="size-4" />
                  <template v-else>{{ i + 1 }}</template>
                </span>
                <span class="min-w-0">
                  <span class="block text-sm font-semibold" :class="i <= alcanzado ? 'text-highlighted' : 'text-dimmed'">{{ p.corto }}</span>
                  <span class="block truncate text-xs text-muted">{{ p.descripcion }}</span>
                </span>
              </button>
            </li>
          </ol>
        </aside>

        <!-- Formulario -->
        <form ref="tarjeta" class="scroll-mt-[calc(var(--ui-header-height)+1rem)] rounded-3xl bg-default shadow-[0_30px_60px_-30px_rgb(40_20_70/0.45)] ring-1 ring-default" novalidate @submit.prevent="siguiente">
          <!-- Avance (celular) -->
          <div class="border-b border-default px-5 pt-5 pb-4 lg:hidden">
            <p class="text-xs font-medium text-muted">
              Paso {{ paso + 1 }} de {{ PASOS.length }}
            </p>
            <div class="mt-2 grid gap-1" :style="{ gridTemplateColumns: `repeat(${PASOS.length}, minmax(0, 1fr))` }" aria-hidden="true">
              <span v-for="(_, i) in PASOS" :key="i" class="h-1.5 rounded-full transition-colors duration-300" :class="i <= paso ? 'bg-marca-600' : 'bg-elevated'" />
            </div>
          </div>

          <div class="p-5 sm:p-8 lg:p-10">
            <header class="mb-8">
              <h2 class="font-display text-[1.65rem] font-bold leading-tight tracking-tight text-highlighted text-balance sm:text-3xl">
                {{ PASOS[paso]!.titulo }}
              </h2>
              <p class="mt-2 max-w-xl text-toned">
                {{ PASOS[paso]!.ayuda }}
              </p>
            </header>

            <!-- Trampa para robots: oculta para las personas -->
            <input v-model="form.sitioWeb" type="text" name="sitio-web" tabindex="-1" autocomplete="off" class="absolute -left-[9999px] size-px opacity-0" aria-hidden="true">

            <Transition :name="direccion === 1 ? 'paso-adelante' : 'paso-atras'" mode="out-in">
              <!-- 1. Sus datos -->
              <div v-if="paso === 0" key="0" class="space-y-6">
                <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <!-- Foto -->
                  <button type="button" class="group relative mx-auto size-28 shrink-0 overflow-hidden rounded-full bg-elevated ring-1 ring-default transition hover:ring-primary sm:mx-0" :aria-label="fotoUrl ? 'Cambiar foto' : 'Agregar foto'" @click="selectorFoto?.click()">
                    <img v-if="fotoUrl" :src="fotoUrl" alt="" class="size-full object-cover">
                    <span v-else class="flex size-full flex-col items-center justify-center gap-1 text-muted">
                      <UIcon name="i-lucide-camera" class="size-7" />
                      <span class="text-xs font-medium">Agregar foto</span>
                    </span>
                    <span v-if="fotoUrl" class="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">Cambiar</span>
                  </button>
                  <input ref="selectorFoto" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="elegirFoto">
                  <div class="text-center sm:text-left">
                    <p class="font-medium text-highlighted">
                      Su foto para la ficha
                    </p>
                    <p class="mt-1 text-sm text-muted">
                      Opcional, pero recomendada: de frente, con buena luz. Las fichas con foto inspiran más confianza.
                    </p>
                  </div>
                </div>

                <div>
                  <p class="mb-2 text-sm font-medium text-highlighted">
                    ¿Cómo debemos llamarle?
                  </p>
                  <div class="inline-flex rounded-full bg-elevated p-1" role="radiogroup" aria-label="Tratamiento">
                    <button v-for="t in (['Dr.', 'Dra.'] as const)" :key="t" type="button" role="radio" :aria-checked="form.titulo === t" class="rounded-full px-5 py-1.5 text-sm font-semibold transition" :class="form.titulo === t ? 'bg-default text-marca-800 shadow-sm dark:text-white' : 'text-muted hover:text-highlighted'" @click="form.titulo = t">
                      {{ t === 'Dr.' ? 'Doctor' : 'Doctora' }}
                    </button>
                  </div>
                </div>

                <div class="grid gap-4 sm:grid-cols-3">
                  <UFormField label="Nombre(s)" required :error="errores.nombre" class="sm:col-span-3">
                    <UInput v-model="form.nombre" size="xl" autocomplete="given-name" class="w-full" />
                  </UFormField>
                  <UFormField label="Primer apellido" required :error="errores.apellidoPaterno" class="sm:col-span-3 md:col-span-1 lg:col-span-3 xl:col-span-1">
                    <UInput v-model="form.apellidoPaterno" size="xl" autocomplete="family-name" class="w-full" />
                  </UFormField>
                  <UFormField label="Segundo apellido" :error="errores.apellidoMaterno" class="sm:col-span-3 md:col-span-1 lg:col-span-3 xl:col-span-1">
                    <UInput v-model="form.apellidoMaterno" size="xl" class="w-full" />
                  </UFormField>
                </div>
                <p v-if="nombreCompleto" class="-mt-2 text-sm text-muted">
                  Así aparecerá: <span class="font-semibold text-highlighted">{{ nombreCompleto }}</span>
                </p>

                <div class="grid gap-4 sm:grid-cols-2">
                  <UFormField label="Correo electrónico" required :error="errores.correo" help="Para avisarle cuando su ficha esté publicada.">
                    <UInput v-model="form.correo" type="email" inputmode="email" autocomplete="email" size="xl" icon="i-lucide-mail" class="w-full" />
                  </UFormField>
                  <UFormField label="Celular" required :error="errores.celular" help="10 dígitos. No se publica.">
                    <UInput v-model="form.celular" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="961 000 0000" size="xl" icon="i-lucide-smartphone" class="w-full" />
                  </UFormField>
                </div>

                <div class="rounded-2xl bg-elevated/60 p-4">
                  <USwitch v-model="form.whatsappMismo" label="Mis pacientes pueden escribirme por WhatsApp a este celular" />
                  <UFormField v-if="!form.whatsappMismo" label="WhatsApp para pacientes" hint="Opcional" :error="errores.whatsapp" class="mt-4">
                    <UInput v-model="form.whatsapp" type="tel" inputmode="tel" placeholder="961 000 0000" size="lg" icon="i-lucide-message-circle" class="w-full" />
                  </UFormField>
                </div>
              </div>

              <!-- 2. Profesión -->
              <div v-else-if="paso === 1" key="1" class="space-y-6">
                <UFormField label="Cédula profesional" required :error="errores.cedula">
                  <UInput v-model="form.cedula" inputmode="numeric" maxlength="8" placeholder="7 u 8 dígitos" size="xl" icon="i-lucide-id-card" class="w-full sm:max-w-xs" />
                  <template #help>
                    ¿No la tiene a la mano? Consúltela en el
                    <a href="https://www.cedulaprofesional.sep.gob.mx/" target="_blank" rel="noopener" class="font-medium text-primary underline-offset-2 hover:underline">Registro Nacional de Profesionistas</a>.
                  </template>
                </UFormField>

                <UFormField label="Especialidad" required :error="errores.especialidadId || errores.especialidadOtra">
                  <USelectMenu v-model="form.especialidad" :items="opcionesEspecialidad" value-key="value" size="xl" icon="i-lucide-stethoscope" placeholder="Elija su especialidad" :search-input="{ placeholder: 'Escriba para buscar…' }" class="w-full" />
                </UFormField>
                <UFormField v-if="form.especialidad === OTRA" label="¿Cuál es su especialidad?" required :error="errores.especialidadOtra">
                  <UInput v-model="form.especialidadOtra" size="xl" class="w-full" />
                </UFormField>

                <div v-if="esEspecialista" class="grid gap-4 sm:grid-cols-2">
                  <UFormField v-if="subespecialidades.length" label="Subespecialidad" hint="Opcional" :error="errores.subespecialidadId" class="sm:col-span-2">
                    <USelectMenu v-model="form.subespecialidadId" :items="subespecialidades" value-key="value" size="xl" placeholder="Ninguna" class="w-full" />
                  </UFormField>
                  <UFormField label="Cédula de especialidad" hint="Opcional" :error="errores.cedulaEspecialidad">
                    <UInput v-model="form.cedulaEspecialidad" inputmode="numeric" maxlength="8" size="xl" class="w-full" />
                  </UFormField>
                </div>

                <UFormField label="¿A qué colegio pertenece?" required :error="errores.colegio" help="El directorio es para médicos colegiados en la Federación.">
                  <USelectMenu v-model="form.colegio" :items="opcionesColegio" value-key="value" size="xl" icon="i-lucide-landmark" placeholder="Elija su colegio" :search-input="{ placeholder: 'Escriba para buscar…' }" class="w-full" />
                </UFormField>
              </div>

              <!-- 3. Dónde atiende -->
              <div v-else-if="paso === 2" key="2" class="space-y-8">
                <div>
                  <p class="mb-3 text-sm text-muted">
                    Puede elegir las dos.
                  </p>
                  <div class="grid gap-3 sm:grid-cols-2">
                    <button
                      v-for="o in LUGARES"
                      :key="o.campo"
                      type="button"
                      role="checkbox"
                      :aria-checked="form[o.campo]"
                      class="relative flex items-start gap-3 rounded-2xl p-4 text-left ring-1 transition"
                      :class="form[o.campo] ? 'bg-marca-50 ring-2 ring-marca-600 dark:bg-white/5' : 'ring-default hover:ring-marca-300'"
                      @click="alternarLugar(o.campo)"
                    >
                      <span class="flex size-10 shrink-0 items-center justify-center rounded-xl" :class="form[o.campo] ? 'bg-marca-700 text-white' : 'bg-elevated text-muted'">
                        <UIcon :name="o.icono" class="size-5" />
                      </span>
                      <span class="min-w-0 pr-6">
                        <span class="block font-semibold text-highlighted">{{ o.titulo }}</span>
                        <span class="block text-sm text-muted">{{ o.detalle }}</span>
                      </span>
                      <UIcon v-if="form[o.campo]" name="i-lucide-circle-check" class="absolute top-4 right-4 size-5 text-marca-700 dark:text-white" />
                    </button>
                  </div>
                  <p v-if="errores.lugar" class="mt-2 text-sm text-error">
                    {{ errores.lugar }}
                  </p>
                </div>

                <!-- Consultorio -->
                <template v-if="form.atiendeConsultorio">
                  <section v-for="(c, i) in form.consultorios" :key="i" class="border-t border-default pt-7">
                    <header class="mb-5 flex items-center justify-between gap-3">
                      <h3 class="font-display text-xl font-semibold text-highlighted">
                        {{ form.consultorios.length > 1 ? `Consultorio ${i + 1}` : 'Su consultorio' }}
                      </h3>
                      <UButton v-if="form.consultorios.length > 1" label="Quitar" icon="i-lucide-trash-2" color="neutral" variant="ghost" size="sm" @click="form.consultorios.splice(i, 1)" />
                    </header>
                    <RegistroMedicoConsultorio v-model="form.consultorios[i]!" :municipios="catalogos?.municipios ?? []" :errores="errores" :prefijo="`consultorios.${i}`" />
                  </section>
                  <UButton v-if="form.consultorios.length < MAX_CONSULTORIOS" label="Agregar otro consultorio" icon="i-lucide-plus" color="neutral" variant="soft" size="lg" block @click="agregarConsultorio" />
                </template>

                <!-- Hospital o institución -->
                <section v-if="form.atiendeInstitucion" class="space-y-4 border-t border-default pt-7">
                  <h3 class="font-display text-xl font-semibold text-highlighted">
                    Hospital o institución
                  </h3>
                  <UFormField label="¿Dónde trabaja?" required :error="errores.institucion">
                    <UInput v-model="form.institucion" placeholder="Ej.: Hospital General de Zona No. 2" size="xl" icon="i-lucide-hospital" class="w-full" />
                  </UFormField>
                  <div class="-mt-1 flex flex-wrap gap-1.5">
                    <button v-for="ins in INSTITUCIONES" :key="ins" type="button" class="rounded-full px-3 py-1 text-sm font-medium ring-1 transition" :class="form.institucion === ins ? 'bg-marca-700 text-white ring-marca-700' : 'text-toned ring-default hover:ring-marca-300'" @click="form.institucion = form.institucion === ins ? '' : ins">
                      {{ ins }}
                    </button>
                  </div>
                  <div class="grid gap-4 sm:grid-cols-2">
                    <UFormField label="Municipio" :error="errores.municipioTrabajoId">
                      <USelectMenu v-model="form.municipioTrabajoId" :items="opcionesMunicipio" value-key="value" size="xl" icon="i-lucide-map-pin" placeholder="Elija el municipio" :search-input="{ placeholder: 'Escriba para buscar…' }" class="w-full" />
                    </UFormField>
                    <UFormField label="Puesto" hint="Opcional" :error="errores.cargo">
                      <UInput v-model="form.cargo" placeholder="Ej.: Médico adscrito" size="xl" class="w-full" />
                    </UFormField>
                  </div>
                  <USwitch v-model="form.mostrarInstitucion" label="Mostrar este lugar en mi ficha pública" class="pt-1" />
                </section>
              </div>

              <!-- 4. Servicios -->
              <div v-else-if="paso === 3" key="3" class="space-y-6">
                <div>
                  <p class="mb-2 text-sm font-medium text-highlighted">
                    Toque los que ofrece
                  </p>
                  <div class="flex flex-wrap gap-2">
                    <button
                      v-for="s in sugerencias"
                      :key="s"
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition active:scale-95"
                      :class="form.servicios.includes(s) ? 'bg-marca-700 text-white ring-marca-700' : 'text-toned ring-default hover:ring-marca-300'"
                      :aria-pressed="form.servicios.includes(s)"
                      @click="alternarServicio(s)"
                    >
                      <UIcon :name="form.servicios.includes(s) ? 'i-lucide-check' : 'i-lucide-plus'" class="size-3.5" />{{ s }}
                    </button>
                  </div>
                </div>

                <UFormField label="¿Algo más?" help="Escriba un servicio o padecimiento y presione Enter." :error="errores.servicios">
                  <div class="flex gap-2">
                    <UInput v-model="nuevoServicio" placeholder="Ej.: Ultrasonido Doppler" size="lg" class="min-w-0 flex-1" @keydown.enter.prevent="agregarServicio" />
                    <UButton label="Agregar" color="neutral" variant="soft" size="lg" :disabled="!nuevoServicio.trim()" @click="agregarServicio" />
                  </div>
                </UFormField>

                <div v-if="propios.length" class="flex flex-wrap gap-2">
                  <span v-for="s in propios" :key="s" class="inline-flex items-center gap-1 rounded-full bg-marca-700 py-1.5 pr-1.5 pl-3.5 text-sm font-medium text-white">
                    {{ s }}
                    <button type="button" class="rounded-full p-0.5 hover:bg-white/20" :aria-label="`Quitar ${s}`" @click="alternarServicio(s)">
                      <UIcon name="i-lucide-x" class="size-3.5" />
                    </button>
                  </span>
                </div>
                <p class="text-sm text-muted">
                  {{ form.servicios.length ? `${form.servicios.length} de ${MAX_SERVICIOS} servicios` : 'Puede elegir hasta 20.' }}
                </p>

                <UFormField label="Preséntese con sus pacientes" hint="Opcional" :error="errores.semblanza" :help="`${form.semblanza.length} / 1500`">
                  <UTextarea v-model="form.semblanza" :rows="4" autoresize placeholder="Ej.: Médico internista con 15 años de experiencia. Atiendo a adultos con diabetes, hipertensión y enfermedades del corazón." class="w-full" />
                </UFormField>
              </div>

              <!-- 5. Datos fiscales y envío -->
              <div v-else key="4" class="space-y-7">
                <div class="flex gap-3 rounded-2xl bg-marca-50 p-4 text-sm text-marca-900 dark:bg-white/5 dark:text-white/85">
                  <UIcon name="i-lucide-lock-keyhole" class="mt-0.5 size-5 shrink-0 text-marca-700 dark:text-white" />
                  <p>Estos datos son sólo para la Federación (facturación y trámites). <strong>No aparecen en su ficha pública.</strong></p>
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                  <UFormField label="RFC" required :error="errores.rfc" class="sm:col-span-2">
                    <UInput v-model="form.rfc" maxlength="13" placeholder="GORL900101AB1" size="xl" class="w-full font-medium tracking-[0.12em] uppercase sm:max-w-xs" autocomplete="off" @update:model-value="v => form.rfc = String(v).toUpperCase()">
                      <template #trailing>
                        <UIcon v-if="rfcValido" name="i-lucide-circle-check" class="size-5 text-success" />
                      </template>
                    </UInput>
                  </UFormField>
                  <UFormField label="Régimen fiscal" hint="Opcional" :error="errores.regimenFiscal">
                    <USelect v-model="form.regimenFiscal" :items="opcionesRegimen" placeholder="Elija su régimen" size="xl" class="w-full" />
                  </UFormField>
                  <UFormField label="Código postal fiscal" hint="Opcional" :error="errores.codigoPostalFiscal">
                    <UInput v-model="form.codigoPostalFiscal" inputmode="numeric" maxlength="5" size="xl" class="w-full" />
                  </UFormField>
                </div>

                <!-- Resumen -->
                <div class="rounded-2xl ring-1 ring-default">
                  <div class="flex items-center gap-4 border-b border-default p-4 sm:p-5">
                    <img v-if="fotoUrl" :src="fotoUrl" alt="" class="size-14 rounded-full object-cover">
                    <span v-else class="flex size-14 items-center justify-center rounded-full bg-marca-100 font-display text-lg font-bold text-marca-700">{{ iniciales }}</span>
                    <div class="min-w-0">
                      <p class="truncate font-semibold text-highlighted">
                        {{ nombreCompleto }}
                      </p>
                      <p class="truncate text-sm text-primary">
                        {{ nombreEspecialidad || 'Medicina general' }}
                      </p>
                    </div>
                  </div>
                  <dl class="divide-y divide-default text-sm">
                    <div v-for="r in resumen" :key="r.etiqueta" class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:px-5">
                      <dt class="text-muted">
                        {{ r.etiqueta }}
                      </dt>
                      <dd class="col-start-1 row-start-2 min-w-0 text-highlighted [overflow-wrap:anywhere] sm:col-start-2 sm:row-start-1">
                        {{ r.valor }}
                      </dd>
                      <button type="button" class="col-start-2 row-start-1 self-start text-xs font-semibold text-primary hover:underline sm:col-start-3" @click="irA(r.paso)">
                        Editar
                      </button>
                    </div>
                  </dl>
                </div>

                <div class="space-y-3">
                  <UCheckbox v-model="form.autorizaPublicar" :ui="{ label: 'text-sm' }">
                    <template #label>
                      Autorizo que la Federación publique en el directorio médico mi nombre, foto, especialidad, consultorio, horario, servicios y teléfonos de consultorio.
                    </template>
                  </UCheckbox>
                  <p v-if="errores.autorizaPublicar" class="text-sm text-error">
                    {{ errores.autorizaPublicar }}
                  </p>
                  <UCheckbox v-model="form.aceptaAviso" :ui="{ label: 'text-sm' }">
                    <template #label>
                      He leído el <NuxtLink to="/aviso-de-privacidad" target="_blank" class="font-medium text-primary underline">aviso de privacidad</NuxtLink>.
                    </template>
                  </UCheckbox>
                  <p v-if="errores.aceptaAviso" class="text-sm text-error">
                    {{ errores.aceptaAviso }}
                  </p>
                </div>
              </div>
            </Transition>

            <UAlert v-if="errorEnvio" color="error" variant="soft" icon="i-lucide-circle-alert" :description="errorEnvio" class="mt-6" />
          </div>

          <!-- Acciones: en el celular quedan fijas abajo -->
          <div class="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-default bg-default/95 px-4 py-3 backdrop-blur lg:static lg:rounded-b-3xl lg:bg-transparent lg:px-10 lg:py-6 lg:backdrop-blur-none">
            <UButton v-if="paso > 0" label="Atrás" icon="i-lucide-arrow-left" color="neutral" variant="ghost" size="xl" @click="atras" />
            <p class="hidden flex-1 text-xs text-muted lg:block">
              <UIcon name="i-lucide-save" class="mr-1 inline size-3.5 align-[-2px]" />Su avance se guarda en este dispositivo.
            </p>
            <UButton
              type="submit"
              :label="paso === PASOS.length - 1 ? 'Enviar mis datos' : 'Continuar'"
              :trailing-icon="paso === PASOS.length - 1 ? 'i-lucide-send' : 'i-lucide-arrow-right'"
              size="xl"
              :loading="enviando"
              class="ml-auto min-w-40 justify-center max-lg:flex-1"
            />
          </div>
        </form>
      </div>
    </UContainer>

    <RecortadorFoto v-model:open="recortando" :archivo="fotoCruda" titulo="Ajuste su foto" @listo="fotoLista" />
  </div>
</template>

<script setup lang="ts">
import { MAX_CONSULTORIOS, MAX_SERVICIOS } from '#shared/schemas/directorio-medico'
import {
  horarioTexto, limpiarRfc, REGIMENES_FISCALES, RFC, registroDirectorioBase, registroDirectorioSchema, sugerenciasServicios,
} from '#shared/schemas/registro-directorio'
import type { ConsultorioForm } from '~/components/registro-medico/Consultorio.vue'
import type { CatalogosRegistroDto } from '~~/server/services/registro-directorio'

definePageMeta({ layout: 'default' })
// En el celular las acciones van fijas abajo: que los campos enfocados no queden debajo de ellas.
useHead({ htmlAttrs: { class: 'con-barra-inferior' } })
useSeoMeta({ title: 'Registro en el directorio médico', description: 'Médicos de Chiapas: registre su consultorio, especialidad y servicios en el directorio médico de la FEACOMECH. Sin costo.' })
useCompartir({ titulo: 'Aparezca en el directorio médico de Chiapas', descripcion: 'Registre su consultorio, especialidad y servicios en el directorio médico de la FEACOMECH. Sin costo, en unos 5 minutos.' })

const PASOS = [
  { id: 'usted', titulo: 'Cuéntenos de usted', corto: 'Sus datos', descripcion: 'Nombre, foto y contacto', icono: 'i-lucide-user-round', ayuda: 'Empecemos por lo básico: así lo verán sus pacientes en el directorio.' },
  { id: 'profesion', titulo: 'Su profesión', corto: 'Su profesión', descripcion: 'Cédula y especialidad', icono: 'i-lucide-graduation-cap', ayuda: 'Con su cédula la Federación confirma sus datos antes de publicar su ficha.' },
  { id: 'lugar', titulo: '¿Dónde atiende a sus pacientes?', corto: 'Dónde atiende', descripcion: 'Consultorio u hospital', icono: 'i-lucide-map-pinned', ayuda: 'En su consultorio particular, en un hospital o institución, o en ambos.' },
  { id: 'servicios', titulo: '¿Qué atiende?', corto: 'Servicios', descripcion: 'Servicios y padecimientos', icono: 'i-lucide-list-checks', ayuda: 'Sus pacientes también lo encontrarán al buscar estos servicios.' },
  { id: 'fiscal', titulo: 'Último paso', corto: 'Datos fiscales', descripcion: 'Revisar y enviar', icono: 'i-lucide-send', ayuda: 'Sus datos fiscales, un repaso rápido y listo.' },
] as const

const LUGARES = [
  { campo: 'atiendeConsultorio', titulo: 'En mi consultorio', detalle: 'Consulta particular; aparecerá en el mapa', icono: 'i-lucide-stethoscope' },
  { campo: 'atiendeInstitucion', titulo: 'En un hospital o institución', detalle: 'IMSS, ISSSTE, hospital privado…', icono: 'i-lucide-hospital' },
] as const

const OTRA = '__otra'
const GENERAL = '__general'
const INSTITUCIONES = ['IMSS', 'ISSSTE', 'IMSS-Bienestar', 'Secretaría de Salud', 'ISSTECH']
const BORRADOR = 'feacomech:registro-directorio-v2'

const { data: catalogos } = await useFetch<CatalogosRegistroDto>('/api/publico/medicos/registro', { key: 'registro-directorio-catalogos' })

const horarioVacio = () => ({ dias: [0, 1, 2, 3, 4], turnos: [{ de: '09:00', a: '14:00' }], notas: '' })
const consultorioVacio = (): ConsultorioForm => ({
  nombre: '', direccion: '', colonia: '', codigoPostal: '', municipioId: '', telefono: '', whatsapp: '',
  horario: horarioVacio(), mapaUrl: '', latitud: null, longitud: null,
})

const form = reactive({
  titulo: 'Dr.' as 'Dr.' | 'Dra.',
  nombre: '', apellidoPaterno: '', apellidoMaterno: '', correo: '', celular: '', whatsappMismo: true, whatsapp: '',
  cedula: '', especialidad: '', especialidadOtra: '', subespecialidadId: '', cedulaEspecialidad: '', colegio: '',
  institucion: '', cargo: '', municipioTrabajoId: '', mostrarInstitucion: true,
  atiendeConsultorio: false, atiendeInstitucion: false,
  consultorios: [] as ConsultorioForm[],
  servicios: [] as string[], semblanza: '',
  rfc: '', regimenFiscal: '', codigoPostalFiscal: '',
  autorizaPublicar: false, aceptaAviso: false, sitioWeb: '',
})

const paso = ref(0)
const alcanzado = ref(0)
const direccion = ref<1 | -1>(1)
const completos = ref(new Set<number>())
const errores = ref<Record<string, string>>({})
const errorEnvio = ref('')
const enviando = ref(false)
const enviado = ref(false)
const tarjeta = useTemplateRef<HTMLFormElement>('tarjeta')

// -- Opciones ------------------------------------------------------------------------------
const opcionesEspecialidad = computed(() => [
  { label: 'Medicina general (sin especialidad)', value: GENERAL },
  ...(catalogos.value?.especialidades ?? []).map(e => ({ label: e.nombre, value: e.id })),
  { label: 'Mi especialidad no está en la lista', value: OTRA },
])
const especialidadElegida = computed(() => catalogos.value?.especialidades.find(e => e.id === form.especialidad))
const esEspecialista = computed(() => !!form.especialidad && form.especialidad !== GENERAL)
const subespecialidades = computed(() => (especialidadElegida.value?.subespecialidades ?? []).map(s => ({ label: s.nombre, value: s.id })))
const nombreEspecialidad = computed(() => (form.especialidad === OTRA ? form.especialidadOtra : especialidadElegida.value?.nombre) ?? '')
const opcionesMunicipio = computed(() => (catalogos.value?.municipios ?? []).map(m => ({ label: m.nombre, value: m.id })))
const opcionesColegio = computed(() => (catalogos.value?.colegios ?? []).map(c => ({ label: c.nombre, value: c.slug })))
const opcionesRegimen = REGIMENES_FISCALES.map(r => ({ label: `${r.clave} · ${r.nombre}`, value: r.clave as string }))

watch(() => form.especialidad, () => {
  if (!subespecialidades.value.some(s => s.value === form.subespecialidadId)) form.subespecialidadId = ''
})

const nombreCompleto = computed(() => [form.titulo, form.nombre, form.apellidoPaterno, form.apellidoMaterno].map(s => s.trim()).filter(Boolean).length > 1
  ? [form.titulo, form.nombre, form.apellidoPaterno, form.apellidoMaterno].map(s => s.trim()).filter(Boolean).join(' ')
  : '')
const iniciales = computed(() => `${form.nombre.trim()[0] ?? ''}${form.apellidoPaterno.trim()[0] ?? ''}`.toUpperCase())
const rfcValido = computed(() => RFC.test(limpiarRfc(form.rfc)))

// -- Servicios -----------------------------------------------------------------------------
const nuevoServicio = ref('')
const sugerencias = computed(() => sugerenciasServicios(nombreEspecialidad.value))
const propios = computed(() => form.servicios.filter(s => !sugerencias.value.includes(s)))
function alternarServicio(s: string) {
  const i = form.servicios.indexOf(s)
  if (i >= 0) form.servicios.splice(i, 1)
  else if (form.servicios.length < MAX_SERVICIOS) form.servicios.push(s)
}
function agregarServicio() {
  for (const s of nuevoServicio.value.split(/[,\n]/).map(x => x.trim().slice(0, 80)).filter(Boolean)) {
    if (!form.servicios.some(x => x.toLowerCase() === s.toLowerCase()) && form.servicios.length < MAX_SERVICIOS) form.servicios.push(s)
  }
  nuevoServicio.value = ''
}

// -- Consultorios --------------------------------------------------------------------------
function alternarLugar(campo: 'atiendeConsultorio' | 'atiendeInstitucion') {
  form[campo] = !form[campo]
  if (campo === 'atiendeConsultorio' && form.atiendeConsultorio && !form.consultorios.length) agregarConsultorio()
}
function agregarConsultorio() {
  const c = consultorioVacio()
  // Prellenado útil: su WhatsApp y, si ya hay un consultorio, el mismo municipio.
  c.municipioId = form.consultorios[0]?.municipioId ?? ''
  c.whatsapp = form.whatsappMismo ? form.celular : form.whatsapp
  form.consultorios.push(c)
}

// -- Foto ----------------------------------------------------------------------------------
const selectorFoto = useTemplateRef<HTMLInputElement>('selectorFoto')
const fotoCruda = ref<Blob | null>(null)
const recortando = ref(false)
const foto = shallowRef<File | null>(null)
const fotoUrl = ref('')
function elegirFoto(e: Event) {
  const archivo = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!archivo) return
  fotoCruda.value = archivo
  recortando.value = true
}
function fotoLista(f: File) {
  foto.value = f
  if (fotoUrl.value) URL.revokeObjectURL(fotoUrl.value)
  fotoUrl.value = URL.createObjectURL(f)
}
onBeforeUnmount(() => fotoUrl.value && URL.revokeObjectURL(fotoUrl.value))

// -- Datos para el servidor ----------------------------------------------------------------
function datos() {
  return {
    titulo: form.titulo, nombre: form.nombre, apellidoPaterno: form.apellidoPaterno, apellidoMaterno: form.apellidoMaterno,
    correo: form.correo, celular: form.celular, whatsapp: form.whatsappMismo ? null : form.whatsapp,
    cedula: form.cedula,
    especialidadId: esEspecialista.value && form.especialidad !== OTRA ? form.especialidad : null,
    especialidadOtra: form.especialidad === OTRA ? form.especialidadOtra : null,
    subespecialidadId: form.subespecialidadId || null, cedulaEspecialidad: esEspecialista.value ? form.cedulaEspecialidad : null, colegio: form.colegio,
    ...(form.atiendeInstitucion
      ? { institucion: form.institucion, cargo: form.cargo, municipioTrabajoId: form.municipioTrabajoId || null, mostrarInstitucion: !!form.institucion && form.mostrarInstitucion }
      : { institucion: null, cargo: null, municipioTrabajoId: null, mostrarInstitucion: false }),
    consultorios: form.atiendeConsultorio
      ? form.consultorios.map(({ horario, ...c }) => ({ ...c, horario: horarioTexto(horario) || null }))
      : [],
    servicios: form.servicios, semblanza: form.semblanza,
    rfc: form.rfc, regimenFiscal: form.regimenFiscal || null, codigoPostalFiscal: form.codigoPostalFiscal,
    aceptaAviso: form.aceptaAviso, autorizaPublicar: form.autorizaPublicar, sitioWeb: form.sitioWeb || undefined,
  }
}

const CAMPOS = [
  ['titulo', 'nombre', 'apellidoPaterno', 'apellidoMaterno', 'correo', 'celular', 'whatsapp'],
  ['cedula', 'especialidadId', 'especialidadOtra', 'subespecialidadId', 'cedulaEspecialidad', 'colegio'],
  ['institucion', 'cargo', 'municipioTrabajoId', 'mostrarInstitucion', 'consultorios'],
  ['servicios', 'semblanza'],
  ['rfc', 'regimenFiscal', 'codigoPostalFiscal', 'aceptaAviso', 'autorizaPublicar'],
] as const

function aErrores(issues: { path: PropertyKey[], message: string }[]) {
  const e: Record<string, string> = {}
  for (const i of issues) e[i.path.map(String).join('.')] ??= i.message
  return e
}

/** Valida el paso actual; devuelve true si se puede avanzar. */
function validarPaso(i: number): boolean {
  const mascara = Object.fromEntries(CAMPOS[i]!.map(c => [c, true])) as Record<string, true>
  const r = registroDirectorioBase.pick(mascara as never).safeParse(datos())
  const e = r.success ? {} : aErrores(r.error.issues)
  if (i === 1 && !form.especialidad) e.especialidadId = 'Elija su especialidad (o «Medicina general»)'
  if (i === 1 && form.especialidad === OTRA && !form.especialidadOtra.trim()) e.especialidadOtra = 'Escriba su especialidad'
  if (i === 2 && !form.atiendeConsultorio && !form.atiendeInstitucion) e.lugar = 'Elija dónde atiende'
  if (i === 2 && form.atiendeInstitucion && !form.institucion.trim()) e.institucion = 'Escriba el nombre del hospital o institución'
  errores.value = e
  return !Object.keys(e).length
}

async function subir() {
  await nextTick()
  tarjeta.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function irA(i: number) {
  if (i > alcanzado.value || i === paso.value) return
  direccion.value = i > paso.value ? 1 : -1
  errores.value = {}
  paso.value = i
  subir()
}

function atras() {
  if (!paso.value) return
  direccion.value = -1
  errores.value = {}
  paso.value--
  subir()
}

async function siguiente() {
  errorEnvio.value = ''
  if (!validarPaso(paso.value)) {
    await nextTick()
    document.querySelector('[aria-invalid="true"], .text-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  completos.value.add(paso.value)
  if (paso.value < PASOS.length - 1) {
    direccion.value = 1
    paso.value++
    alcanzado.value = Math.max(alcanzado.value, paso.value)
    subir()
    return
  }
  await enviar()
}

async function enviar() {
  const r = registroDirectorioSchema.safeParse(datos())
  if (!r.success) {
    errores.value = aErrores(r.error.issues)
    const primero = CAMPOS.findIndex(c => c.some(campo => Object.keys(errores.value).some(k => k === campo || k.startsWith(`${campo}.`))))
    if (primero >= 0 && primero !== paso.value) irA(primero)
    return
  }
  enviando.value = true
  try {
    const cuerpo = new FormData()
    cuerpo.append('datos', JSON.stringify(datos()))
    if (foto.value) cuerpo.append('foto', foto.value, 'foto.jpg')
    await $fetch('/api/publico/medicos/registro', { method: 'POST', body: cuerpo })
    localStorage.removeItem(BORRADOR)
    enviado.value = true
    subir()
  }
  catch (e) {
    const err = e as { data?: { message?: string, data?: { campos?: Record<string, string> } } }
    if (err.data?.data?.campos) errores.value = err.data.data.campos
    errorEnvio.value = err.data?.message ?? 'No se pudo enviar. Revise su conexión e inténtelo de nuevo.'
  }
  finally {
    enviando.value = false
  }
}

// -- Borrador en el navegador (sin la foto) ------------------------------------------------
onMounted(() => {
  try {
    const b = JSON.parse(localStorage.getItem(BORRADOR) ?? 'null')
    if (b?.form) {
      Object.assign(form, b.form, { aceptaAviso: false, sitioWeb: '' })
      alcanzado.value = Math.min(b.alcanzado ?? 0, PASOS.length - 1)
      completos.value = new Set(Array.from({ length: alcanzado.value }, (_, i) => i))
    }
  }
  catch { /* borrador dañado: se ignora */ }
})
let temporizador: ReturnType<typeof setTimeout> | undefined
watch([form, alcanzado], () => {
  if (enviado.value) return
  clearTimeout(temporizador)
  temporizador = setTimeout(() => localStorage.setItem(BORRADOR, JSON.stringify({ form: { ...form, sitioWeb: '' }, alcanzado: alcanzado.value })), 400)
}, { deep: true })

// -- Resumen -------------------------------------------------------------------------------
const resumen = computed(() => {
  const municipio = (id: string) => catalogos.value?.municipios.find(m => m.id === id)?.nombre
  return [
    { paso: 0, etiqueta: 'Contacto', valor: [form.correo, form.celular].filter(Boolean).join(' · ') },
    { paso: 1, etiqueta: 'Colegio', valor: catalogos.value?.colegios.find(c => c.slug === form.colegio)?.nombre ?? '' },
    { paso: 1, etiqueta: 'Cédula', valor: [form.cedula, form.cedulaEspecialidad && `especialidad ${form.cedulaEspecialidad}`].filter(Boolean).join(' · ') },
    { paso: 2, etiqueta: 'Consultorio', valor: form.atiendeConsultorio ? form.consultorios.map(c => [c.direccion, c.colonia, municipio(c.municipioId)].filter(Boolean).join(', ')).join(' | ') : 'No atiende en consultorio' },
    ...(form.atiendeInstitucion ? [{ paso: 2, etiqueta: 'Institución', valor: [form.institucion, form.cargo, municipio(form.municipioTrabajoId)].filter(Boolean).join(' · ') }] : []),
    { paso: 3, etiqueta: 'Servicios', valor: form.servicios.length ? form.servicios.slice(0, 4).join(', ') + (form.servicios.length > 4 ? ` y ${form.servicios.length - 4} más` : '') : 'Sin registrar' },
  ]
})
</script>

<style scoped>
.paso-adelante-enter-active, .paso-adelante-leave-active,
.paso-atras-enter-active, .paso-atras-leave-active { transition: opacity 180ms ease, transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1); }
.paso-adelante-enter-from { opacity: 0; transform: translateX(16px); }
.paso-adelante-leave-to { opacity: 0; transform: translateX(-16px); }
.paso-atras-enter-from { opacity: 0; transform: translateX(-16px); }
.paso-atras-leave-to { opacity: 0; transform: translateX(16px); }
@media (prefers-reduced-motion: reduce) {
  .paso-adelante-enter-active, .paso-adelante-leave-active, .paso-atras-enter-active, .paso-atras-leave-active { transition: opacity 120ms ease; }
  .paso-adelante-enter-from, .paso-adelante-leave-to, .paso-atras-enter-from, .paso-atras-leave-to { transform: none; }
}
</style>

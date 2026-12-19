<!-- Registro de médicos: enlace público para que cada médico capture sus datos en este orden:
     nombre, RFC, CURP, cédulas, certificaciones, contacto y domicilio de trabajo. Después elige si
     aparece en el directorio médico y con qué domicilios; sólo entonces se piden sus servicios.
     El colegio se pide a todos: la Federación registra a médicos colegiados y su colegio confirma
     primero que es integrante. Validado paso a paso; el avance se guarda en el navegador para retomarlo. La
     Federación revisa la solicitud antes de publicar nada. -->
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
          Registro de médicos de Chiapas
        </h1>
        <p class="mt-3 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
          Registre sus datos profesionales en la Federación y, si lo desea, aparezca en el directorio médico para que sus pacientes lo encuentren.
        </p>
        <ul class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
          <li class="flex items-center gap-2">
            <UIcon name="i-lucide-badge-check" class="size-4 text-acento-300" />Para médicos colegiados, sin costo
          </li>
          <li class="flex items-center gap-2">
            <UIcon name="i-lucide-clock" class="size-4 text-acento-300" />Unos 5 minutos
          </li>
          <li class="flex items-center gap-2">
            <UIcon name="i-lucide-shield-check" class="size-4 text-acento-300" />Su colegio y la Federación revisan sus datos antes de publicarlos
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
          Primero la presidencia de su colegio confirma que usted es integrante; después la Federación revisa sus cédulas.
          <template v-if="form.apareceDirectorio">
            Al aprobarse, su ficha aparecerá en el directorio médico y en la página de su colegio;
          </template>
          <template v-else>
            Al aprobarse, quedará registrado en su colegio y en la Federación;
          </template>
          si falta algo, le escribiremos a <strong class="text-highlighted">{{ form.correo }}</strong>.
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
                {{ PASOS[paso]?.titulo }}
              </h2>
              <p class="mt-2 max-w-xl text-toned">
                {{ PASOS[paso]?.ayuda }}
              </p>
            </header>

            <!-- Trampa para robots: oculta para las personas -->
            <input v-model="form.sitioWeb" type="text" name="sitio-web" tabindex="-1" autocomplete="off" class="absolute -left-[9999px] size-px opacity-0" aria-hidden="true">

            <Transition :name="direccion === 1 ? 'paso-adelante' : 'paso-atras'" mode="out-in">
              <!-- 1. Datos personales: nombre, RFC y CURP -->
              <div v-if="pasoId === 'personales'" key="personales" class="space-y-6">
                <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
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
                      Su fotografía
                    </p>
                    <p class="mt-1 text-sm text-muted">
                      Opcional, pero recomendada: de frente, con buena luz. Si aparece en el directorio, las fichas con foto inspiran más confianza.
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
                  <UFormField label="RFC" required :error="errores.rfc" help="13 caracteres, con homoclave.">
                    <UInput v-model="form.rfc" maxlength="13" placeholder="GORL900101AB1" size="xl" class="w-full font-medium tracking-[0.12em] uppercase" autocomplete="off" @update:model-value="v => form.rfc = String(v).toUpperCase()">
                      <template #trailing>
                        <UIcon v-if="rfcValido" name="i-lucide-circle-check" class="size-5 text-success" />
                      </template>
                    </UInput>
                  </UFormField>
                  <UFormField label="CURP" required :error="errores.curp">
                    <UInput v-model="form.curp" maxlength="18" placeholder="GORL900101MCSNPR09" size="xl" class="w-full font-medium tracking-[0.12em] uppercase" autocomplete="off" @update:model-value="v => form.curp = String(v).toUpperCase()">
                      <template #trailing>
                        <UIcon v-if="curpValida" name="i-lucide-circle-check" class="size-5 text-success" />
                      </template>
                    </UInput>
                    <template #help>
                      18 caracteres. ¿No la recuerda? Consúltela en
                      <a href="https://www.gob.mx/curp/" target="_blank" rel="noopener" class="font-medium text-primary underline-offset-2 hover:underline">gob.mx/curp</a>.
                    </template>
                  </UFormField>
                </div>
                <div class="flex gap-3 rounded-2xl bg-marca-50 p-4 text-sm text-marca-900 dark:bg-white/5 dark:text-white/85">
                  <UIcon name="i-lucide-lock-keyhole" class="mt-0.5 size-5 shrink-0 text-marca-700 dark:text-white" />
                  <p>Su RFC y su CURP son sólo para la Federación. <strong>Nunca se publican.</strong></p>
                </div>
              </div>

              <!-- 2. Cédulas y certificaciones -->
              <div v-else-if="pasoId === 'profesion'" key="profesion" class="space-y-6">
                <UFormField label="¿A qué colegio pertenece?" required :error="errores.colegio" help="La presidencia de su colegio confirmará que usted es integrante.">
                  <USelectMenu v-model="form.colegio" :items="opcionesColegio" value-key="value" size="xl" icon="i-lucide-landmark" placeholder="Elija su colegio" :search-input="{ placeholder: 'Escriba para buscar…' }" class="w-full" />
                </UFormField>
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
                  <UFormField label="Cédula de especialidad" hint="Si la tiene" :error="errores.cedulaEspecialidad">
                    <UInput v-model="form.cedulaEspecialidad" inputmode="numeric" maxlength="8" placeholder="7 u 8 dígitos" size="xl" icon="i-lucide-id-card" class="w-full" />
                  </UFormField>
                  <UFormField v-if="subespecialidades.length" label="Subespecialidad" hint="Opcional" :error="errores.subespecialidadId">
                    <USelectMenu v-model="form.subespecialidadId" :items="subespecialidades" value-key="value" size="xl" placeholder="Ninguna" class="w-full" />
                  </UFormField>
                </div>

                <!-- Certificación de consejo -->
                <section class="rounded-2xl p-4 ring-1 ring-default sm:p-5">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="font-semibold text-highlighted">
                        Certificación de consejo
                      </p>
                      <p class="text-sm text-muted">
                        Del consejo de su especialidad o de medicina general.
                      </p>
                    </div>
                    <RegistroMedicoSiNo v-model="form.certConsejo" etiqueta="¿Está certificado por un consejo?" />
                  </div>
                  <div v-if="form.certConsejo" class="mt-4 grid gap-4 sm:grid-cols-2">
                    <UFormField label="Consejo que lo certifica" required :error="errores.certConsejoNombre" class="sm:col-span-2">
                      <UInput v-model="form.certConsejoNombre" placeholder="Ej.: Consejo Mexicano de Medicina Interna" size="xl" icon="i-lucide-award" class="w-full" />
                    </UFormField>
                    <UFormField label="Número de certificado" hint="Si lo tiene a la mano" :error="errores.certConsejoFolio">
                      <UInput v-model="form.certConsejoFolio" size="xl" class="w-full" />
                    </UFormField>
                    <UFormField label="Vigente hasta" required :error="errores.certConsejoVigencia">
                      <UInput v-model="form.certConsejoVigencia" type="date" size="xl" class="w-full" />
                    </UFormField>
                  </div>
                </section>

                <!-- Certificación CMM -->
                <section class="rounded-2xl p-4 ring-1 ring-default sm:p-5">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="font-semibold text-highlighted">
                        Certificación CMM
                      </p>
                      <p class="text-sm text-muted">
                        Colegio Médico de México.
                      </p>
                    </div>
                    <RegistroMedicoSiNo v-model="form.certCmm" etiqueta="¿Tiene la certificación CMM?" />
                  </div>
                  <div v-if="form.certCmm" class="mt-4 grid gap-4 sm:grid-cols-2">
                    <UFormField label="Número de certificado" hint="Si lo tiene a la mano" :error="errores.certCmmFolio">
                      <UInput v-model="form.certCmmFolio" size="xl" class="w-full" />
                    </UFormField>
                    <UFormField label="Vigente hasta" required :error="errores.certCmmVigencia">
                      <UInput v-model="form.certCmmVigencia" type="date" size="xl" class="w-full" />
                    </UFormField>
                  </div>
                </section>
              </div>

              <!-- 3. Contacto -->
              <div v-else-if="pasoId === 'contacto'" key="contacto" class="space-y-6">
                <div class="grid gap-4 sm:grid-cols-2">
                  <UFormField label="Correo electrónico" required :error="errores.correo" help="Para avisarle cuando revisemos sus datos.">
                    <UInput v-model="form.correo" type="email" inputmode="email" autocomplete="email" size="xl" icon="i-lucide-mail" class="w-full" />
                  </UFormField>
                  <UFormField label="Teléfono celular" required :error="errores.celular" help="10 dígitos. No se publica.">
                    <UInput v-model="form.celular" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="961 000 0000" size="xl" icon="i-lucide-smartphone" class="w-full" />
                  </UFormField>
                </div>

                <div class="rounded-2xl bg-elevated/60 p-4">
                  <USwitch v-model="form.whatsappMismo" label="Uso WhatsApp en este mismo número" />
                  <UFormField v-if="!form.whatsappMismo" label="Número de WhatsApp" hint="Opcional" :error="errores.whatsapp" class="mt-4">
                    <UInput v-model="form.whatsapp" type="tel" inputmode="tel" placeholder="961 000 0000" size="lg" icon="i-lucide-message-circle" class="w-full" />
                  </UFormField>
                </div>
              </div>

              <!-- 4. Domicilio de trabajo -->
              <div v-else-if="pasoId === 'trabajo'" key="trabajo" class="space-y-8">
                <div>
                  <p class="mb-3 text-sm text-muted">
                    ¿Dónde trabaja? Puede elegir las dos.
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

                <!-- Hospital o institución -->
                <section v-if="form.atiendeInstitucion" class="space-y-4 border-t border-default pt-7">
                  <h3 class="font-display text-xl font-semibold text-highlighted">
                    Hospital o institución
                  </h3>
                  <UFormField label="Nombre del hospital o institución" required :error="errores.institucion">
                    <UInput v-model="form.institucion" placeholder="Ej.: Hospital General de Zona No. 2" size="xl" icon="i-lucide-hospital" class="w-full" />
                  </UFormField>
                  <div class="-mt-1 flex flex-wrap gap-1.5">
                    <button v-for="ins in INSTITUCIONES" :key="ins" type="button" class="rounded-full px-3 py-1 text-sm font-medium ring-1 transition" :class="form.institucion === ins ? 'bg-marca-700 text-white ring-marca-700' : 'text-toned ring-default hover:ring-marca-300'" @click="form.institucion = form.institucion === ins ? '' : ins">
                      {{ ins }}
                    </button>
                  </div>
                  <UFormField label="Puesto" hint="Opcional" :error="errores.cargo">
                    <UInput v-model="form.cargo" placeholder="Ej.: Médico adscrito" size="xl" class="w-full" />
                  </UFormField>
                  <UFormField label="Municipio" required :error="errores.municipioTrabajoId">
                    <USelectMenu v-model="form.municipioTrabajoId" :items="opcionesMunicipio" value-key="value" size="xl" icon="i-lucide-map-pin" placeholder="Elija el municipio" :search-input="{ placeholder: 'Escriba para buscar…' }" class="w-full" />
                  </UFormField>
                  <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                    <UFormField label="Colonia o barrio" :error="errores.coloniaTrabajo">
                      <UInput v-model="form.coloniaTrabajo" size="xl" class="w-full" />
                    </UFormField>
                    <UFormField label="Código postal" :error="errores.codigoPostalTrabajo">
                      <UInput v-model="form.codigoPostalTrabajo" inputmode="numeric" maxlength="5" size="xl" class="w-full" />
                    </UFormField>
                  </div>
                  <UFormField label="Calle y número" required :error="errores.direccionTrabajo">
                    <UInput v-model="form.direccionTrabajo" placeholder="Ej.: Blvd. Belisario Domínguez 1000" size="xl" class="w-full" />
                  </UFormField>
                </section>

                <!-- Consultorio particular -->
                <template v-if="form.atiendeConsultorio">
                  <section v-for="(c, i) in form.consultorios" :key="i" class="border-t border-default pt-7">
                    <header class="mb-5 flex items-center justify-between gap-3">
                      <h3 class="font-display text-xl font-semibold text-highlighted">
                        {{ form.consultorios.length > 1 ? `Consultorio particular ${i + 1}` : 'Consultorio particular' }}
                      </h3>
                      <UButton v-if="form.consultorios.length > 1" label="Quitar" icon="i-lucide-trash-2" color="neutral" variant="ghost" size="sm" @click="quitarConsultorio(i)" />
                    </header>
                    <RegistroMedicoConsultorio v-model="form.consultorios[i]!" v-model:fachada="fachadas[i]" :municipios="catalogos?.municipios ?? []" :errores="errores" :prefijo="`consultorios.${i}`" />
                  </section>
                  <UButton v-if="form.consultorios.length < MAX_CONSULTORIOS" label="Agregar otro consultorio" icon="i-lucide-plus" color="neutral" variant="soft" size="lg" block @click="agregarConsultorio" />
                </template>
              </div>

              <!-- 5. Directorio médico: ¿aparece? ¿con qué domicilio? -->
              <div v-else-if="pasoId === 'directorio'" key="directorio" class="space-y-7">
                <div class="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="¿Quiere aparecer en el directorio médico?">
                  <button
                    v-for="o in OPCIONES_DIRECTORIO"
                    :key="String(o.valor)"
                    type="button"
                    role="radio"
                    :aria-checked="form.apareceDirectorio === o.valor"
                    class="relative flex items-start gap-3 rounded-2xl p-4 text-left ring-1 transition"
                    :class="form.apareceDirectorio === o.valor ? 'bg-marca-50 ring-2 ring-marca-600 dark:bg-white/5' : 'ring-default hover:ring-marca-300'"
                    @click="elegirDirectorio(o.valor)"
                  >
                    <span class="flex size-10 shrink-0 items-center justify-center rounded-xl" :class="form.apareceDirectorio === o.valor ? 'bg-marca-700 text-white' : 'bg-elevated text-muted'">
                      <UIcon :name="o.icono" class="size-5" />
                    </span>
                    <span class="min-w-0 pr-6">
                      <span class="block font-semibold text-highlighted">{{ o.titulo }}</span>
                      <span class="block text-sm text-muted">{{ o.detalle }}</span>
                    </span>
                    <UIcon v-if="form.apareceDirectorio === o.valor" name="i-lucide-circle-check" class="absolute top-4 right-4 size-5 text-marca-700 dark:text-white" />
                  </button>
                </div>
                <p v-if="errores.apareceDirectorio" class="-mt-4 text-sm text-error">
                  {{ errores.apareceDirectorio }}
                </p>

                <div v-if="form.apareceDirectorio">
                  <p class="font-medium text-highlighted">
                    ¿Qué domicilio quiere que aparezca?
                  </p>
                  <p class="mt-0.5 mb-3 text-sm text-muted">
                    Puede elegir más de uno. Los que no elija no se publican.
                  </p>
                  <div class="space-y-2">
                    <button
                      v-for="dom in domicilios"
                      :key="dom.clave"
                      type="button"
                      role="checkbox"
                      :aria-checked="dom.elegido"
                      class="flex w-full items-start gap-3 rounded-2xl p-4 text-left ring-1 transition"
                      :class="dom.elegido ? 'bg-marca-50 ring-2 ring-marca-600 dark:bg-white/5' : 'ring-default hover:ring-marca-300'"
                      @click="alternarDomicilio(dom.clave)"
                    >
                      <UIcon :name="dom.elegido ? 'i-lucide-square-check' : 'i-lucide-square'" class="mt-0.5 size-5 shrink-0" :class="dom.elegido ? 'text-marca-700 dark:text-white' : 'text-dimmed'" />
                      <UIcon :name="dom.icono" class="mt-0.5 size-5 shrink-0 text-muted" />
                      <span class="min-w-0">
                        <span class="block font-semibold text-highlighted">{{ dom.titulo }}</span>
                        <span class="block text-sm text-muted">{{ dom.direccion }}</span>
                      </span>
                    </button>
                  </div>
                  <p v-if="errores.consultoriosPublicos" class="mt-2 text-sm text-error">
                    {{ errores.consultoriosPublicos }}
                  </p>
                </div>
              </div>

              <!-- 6. Su ficha (sólo si aparece en el directorio) -->
              <div v-else-if="pasoId === 'ficha'" key="ficha" class="space-y-7">
                <div>
                  <p class="mb-2 text-sm font-medium text-highlighted">
                    ¿Qué atiende? Toque los servicios que ofrece
                  </p>
                  <div class="flex flex-wrap gap-2">
                    <button
                      v-for="sv in sugerencias"
                      :key="sv"
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition active:scale-95"
                      :class="form.servicios.includes(sv) ? 'bg-marca-700 text-white ring-marca-700' : 'text-toned ring-default hover:ring-marca-300'"
                      :aria-pressed="form.servicios.includes(sv)"
                      @click="alternarServicio(sv)"
                    >
                      <UIcon :name="form.servicios.includes(sv) ? 'i-lucide-check' : 'i-lucide-plus'" class="size-3.5" />{{ sv }}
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
                  <span v-for="sv in propios" :key="sv" class="inline-flex items-center gap-1 rounded-full bg-marca-700 py-1.5 pr-1.5 pl-3.5 text-sm font-medium text-white">
                    {{ sv }}
                    <button type="button" class="rounded-full p-0.5 hover:bg-white/20" :aria-label="`Quitar ${sv}`" @click="alternarServicio(sv)">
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

                <UFormField label="¿Tiene sitio web?" hint="Opcional" :error="errores.paginaWeb" help="Su página o la de su clínica. Aparecerá como enlace en su ficha.">
                  <UInput v-model="form.paginaWeb" type="url" inputmode="url" autocomplete="url" size="lg" icon="i-lucide-globe" placeholder="https://www.miclinica.com" class="w-full" @blur="completarWeb" />
                </UFormField>
              </div>

              <!-- 7. Revisar y enviar -->
              <div v-else key="enviar" class="space-y-7">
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
                    <div v-for="r in resumen" :key="r.etiqueta" class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:px-5">
                      <dt class="text-muted">
                        {{ r.etiqueta }}
                      </dt>
                      <dd class="col-start-1 row-start-2 min-w-0 whitespace-pre-line text-highlighted [overflow-wrap:anywhere] sm:col-start-2 sm:row-start-1">
                        {{ r.valor }}
                      </dd>
                      <button type="button" class="col-start-2 row-start-1 self-start text-xs font-semibold text-primary hover:underline sm:col-start-3" @click="irA(indice(r.paso))">
                        Editar
                      </button>
                    </div>
                  </dl>
                </div>

                <!-- Aceptaciones: muy visibles; si intenta enviar sin marcarlas, se le lleva aquí y se resaltan -->
                <section
                  ref="bloqueAcepto"
                  class="scroll-mt-28 rounded-2xl p-4 transition-colors duration-300 sm:p-5"
                  :class="[faltanAceptaciones.length && avisarAceptaciones ? 'bg-error/5 ring-2 ring-error' : 'bg-marca-50 ring-1 ring-marca-200 dark:bg-white/5 dark:ring-white/10', { sacudir: sacudiendo }]"
                  aria-labelledby="titulo-acepto"
                >
                  <div class="flex items-start gap-3">
                    <span class="flex size-9 shrink-0 items-center justify-center rounded-full" :class="faltanAceptaciones.length ? 'bg-marca-700 text-white' : 'bg-success text-white'">
                      <UIcon :name="faltanAceptaciones.length ? 'i-lucide-hand' : 'i-lucide-check'" class="size-5" />
                    </span>
                    <div class="min-w-0">
                      <h3 id="titulo-acepto" class="font-display text-lg font-semibold text-highlighted">
                        {{ faltanAceptaciones.length ? 'Antes de enviar, marque ' + (aceptaciones.length > 1 ? 'las casillas' : 'la casilla') : 'Todo listo para enviar' }}
                      </h3>
                      <p class="text-sm text-muted">
                        {{ faltanAceptaciones.length ? 'Toque cada recuadro para aceptarlo. Sin esto no podemos recibir sus datos.' : 'Toque «Enviar mis datos» para terminar.' }}
                      </p>
                    </div>
                  </div>

                  <div class="mt-4 space-y-2.5">
                    <UCheckbox
                      v-for="a in aceptaciones"
                      :key="a.campo"
                      v-model="form[a.campo]"
                      variant="card"
                      size="lg"
                      :color="!form[a.campo] && avisarAceptaciones ? 'error' : 'primary'"
                      :highlight="!form[a.campo] && avisarAceptaciones"
                      :ui="{ root: 'bg-default', label: 'text-sm font-medium leading-snug', description: 'text-sm' }"
                    >
                      <template #label>
                        <span v-if="a.campo === 'aceptaAviso'">He leído y acepto el <NuxtLink to="/aviso-de-privacidad" target="_blank" class="text-primary underline" @click.stop>aviso de privacidad</NuxtLink>.</span>
                        <span v-else>{{ a.texto }}</span>
                      </template>
                      <template v-if="!form[a.campo] && avisarAceptaciones" #description>
                        <span class="text-error">Falta marcar esta casilla.</span>
                      </template>
                    </UCheckbox>
                  </div>
                </section>
              </div>
            </Transition>

            <UAlert v-if="errorEnvio" color="error" variant="soft" icon="i-lucide-circle-alert" :description="errorEnvio" class="mt-6" />
          </div>

          <!-- Acciones: en el celular quedan fijas abajo -->
          <div class="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-default bg-default/95 px-4 py-3 backdrop-blur lg:static lg:rounded-b-3xl lg:bg-transparent lg:px-10 lg:py-6 lg:backdrop-blur-none">
            <!-- Celular: si faltan casillas y no están a la vista, un aviso encima del botón lleva a ellas -->
            <Transition name="aviso">
              <button
                v-if="recordarAceptaciones && !bloqueVisible"
                type="button"
                class="absolute inset-x-4 -top-12 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-full bg-warning px-4 py-2.5 text-sm font-semibold text-white shadow-lg lg:hidden"
                @click="llevarAAceptaciones"
              >
                <UIcon name="i-lucide-hand" class="size-4" />
                {{ textoFaltan }}
                <UIcon name="i-lucide-arrow-down" class="size-4" />
              </button>
            </Transition>
            <UButton v-if="paso > 0" label="Atrás" icon="i-lucide-arrow-left" color="neutral" variant="ghost" size="xl" @click="atras" />
            <button v-if="recordarAceptaciones" type="button" class="hidden flex-1 items-center gap-1.5 text-left text-sm font-semibold text-warning hover:underline lg:flex" @click="llevarAAceptaciones">
              <UIcon name="i-lucide-hand" class="size-4" />{{ textoFaltan }}
            </button>
            <p v-else class="hidden flex-1 text-xs text-muted lg:block">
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
import { useElementVisibility } from '@vueuse/core'
import { MAX_CONSULTORIOS, MAX_SERVICIOS } from '#shared/schemas/directorio-medico'
import {
  CURP, horarioTexto, limpiarCurp, limpiarRfc, RFC, registroDirectorioBase, registroDirectorioSchema, sugerenciasServicios,
} from '#shared/schemas/registro-directorio'
import type { ConsultorioForm } from '~/components/registro-medico/Consultorio.vue'
import type { CatalogosRegistroDto } from '~~/server/services/registro-directorio'

definePageMeta({ layout: 'default' })
// En el celular las acciones van fijas abajo: que los campos enfocados no queden debajo de ellas.
useHead({ htmlAttrs: { class: 'con-barra-inferior' } })
// El enlace no es público: la Federación lo envía por correo a quien lo pide en Contacto. Por eso
// no se indexa ni aparece en el mapa del sitio (tampoco en robots.txt, que lo anunciaría).
useSeoMeta({ title: 'Registro de médicos', description: 'Médicos de Chiapas: registre sus datos profesionales en la FEACOMECH y, si lo desea, aparezca en el directorio médico. Sin costo.', robots: 'noindex, nofollow' })
useCompartir({ titulo: 'Registro de médicos de Chiapas', descripcion: 'Registre sus datos profesionales en la FEACOMECH y aparezca en el directorio médico. Sin costo, en unos 5 minutos.' })

type IdPaso = 'personales' | 'profesion' | 'contacto' | 'trabajo' | 'directorio' | 'ficha' | 'enviar'

const TODOS_LOS_PASOS: { id: IdPaso, titulo: string, corto: string, descripcion: string, ayuda: string }[] = [
  { id: 'personales', titulo: 'Sus datos personales', corto: 'Datos personales', descripcion: 'Foto, nombre, RFC y CURP', ayuda: 'Empecemos por lo básico. Su RFC y su CURP no se publican.' },
  { id: 'profesion', titulo: 'Su colegio y sus cédulas', corto: 'Colegio y cédulas', descripcion: 'Colegio, cédulas y certificaciones', ayuda: 'Su colegio confirma que es integrante; con su cédula la Federación valida sus datos.' },
  { id: 'contacto', titulo: '¿Cómo lo contactamos?', corto: 'Contacto', descripcion: 'Correo y teléfono', ayuda: 'Por aquí le avisaremos cuando revisemos su registro.' },
  { id: 'trabajo', titulo: 'Su domicilio de trabajo', corto: 'Domicilio de trabajo', descripcion: 'Institución o consultorio', ayuda: 'En un hospital o institución, en su consultorio particular, o en ambos.' },
  { id: 'directorio', titulo: '¿Quiere aparecer en el directorio médico?', corto: 'Directorio médico', descripcion: 'Si aparece y con qué domicilio', ayuda: 'El directorio es público: sus pacientes lo encuentran por especialidad y cercanía.' },
  { id: 'ficha', titulo: 'Su ficha en el directorio', corto: 'Su ficha', descripcion: 'Servicios y presentación', ayuda: 'Lo que verán sus pacientes al encontrarlo.' },
  { id: 'enviar', titulo: 'Revise y envíe', corto: 'Enviar', descripcion: 'Revisar y enviar', ayuda: 'Un repaso rápido y listo.' },
]

const LUGARES = [
  { campo: 'atiendeInstitucion', titulo: 'En un hospital o institución', detalle: 'IMSS, ISSSTE, hospital privado…', icono: 'i-lucide-hospital' },
  { campo: 'atiendeConsultorio', titulo: 'En mi consultorio particular', detalle: 'Consulta particular, con su ubicación en el mapa', icono: 'i-lucide-stethoscope' },
] as const

const OPCIONES_DIRECTORIO = [
  { valor: true, titulo: 'Sí, quiero aparecer', detalle: 'Con su especialidad, el domicilio que elija y cómo pedir cita.', icono: 'i-lucide-map' },
  { valor: false, titulo: 'No por ahora', detalle: 'Sus datos quedan sólo en el registro de la Federación.', icono: 'i-lucide-eye-off' },
] as const

const OTRA = '__otra'
const GENERAL = '__general'
const INSTITUCIONES = ['IMSS', 'ISSSTE', 'IMSS-Bienestar', 'Secretaría de Salud', 'ISSTECH']
const BORRADOR = 'feacomech:registro-directorio-v3'

const { data: catalogos } = await useFetch<CatalogosRegistroDto>('/api/publico/medicos/registro', { key: 'registro-directorio-catalogos' })

const horarioVacio = () => ({ dias: [0, 1, 2, 3, 4], turnos: [{ de: '09:00', a: '14:00' }], notas: '' })
const consultorioVacio = (): ConsultorioForm => ({
  nombre: '', direccion: '', colonia: '', codigoPostal: '', municipioId: '', telefono: '', whatsapp: '',
  horario: horarioVacio(), mapaUrl: '', latitud: null, longitud: null,
})

const form = reactive({
  titulo: 'Dr.' as 'Dr.' | 'Dra.',
  nombre: '', apellidoPaterno: '', apellidoMaterno: '', rfc: '', curp: '',
  cedula: '', especialidad: '', especialidadOtra: '', subespecialidadId: '', cedulaEspecialidad: '',
  certConsejo: false, certConsejoNombre: '', certConsejoFolio: '', certConsejoVigencia: '',
  certCmm: false, certCmmFolio: '', certCmmVigencia: '',
  correo: '', celular: '', whatsappMismo: true, whatsapp: '',
  atiendeInstitucion: false, atiendeConsultorio: false,
  institucion: '', cargo: '', municipioTrabajoId: '', direccionTrabajo: '', coloniaTrabajo: '', codigoPostalTrabajo: '',
  consultorios: [] as ConsultorioForm[],
  apareceDirectorio: null as boolean | null, mostrarInstitucion: false, consultoriosPublicos: [] as number[],
  colegio: '', servicios: [] as string[], semblanza: '', paginaWeb: '',
  autorizaPublicar: false, aceptaAviso: false, sitioWeb: '',
})

/** Foto de la fachada de cada consultorio, por posición (es un archivo: no va en el borrador). */
const fachadas = ref<(File | null)[]>([])

/** La ficha sólo se pide si quiere aparecer en el directorio. */
const PASOS = computed(() => TODOS_LOS_PASOS.filter(p => p.id !== 'ficha' || form.apareceDirectorio === true))
const indice = (id: IdPaso) => PASOS.value.findIndex(p => p.id === id)

const paso = ref(0)
const pasoId = computed(() => PASOS.value[paso.value]?.id ?? 'personales')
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
const nombreMunicipio = (id: string) => catalogos.value?.municipios.find(m => m.id === id)?.nombre

watch(() => form.especialidad, () => {
  if (!subespecialidades.value.some(s => s.value === form.subespecialidadId)) form.subespecialidadId = ''
})

const nombreCompleto = computed(() => [form.titulo, form.nombre, form.apellidoPaterno, form.apellidoMaterno].map(s => s.trim()).filter(Boolean).length > 1
  ? [form.titulo, form.nombre, form.apellidoPaterno, form.apellidoMaterno].map(s => s.trim()).filter(Boolean).join(' ')
  : '')
const iniciales = computed(() => `${form.nombre.trim()[0] ?? ''}${form.apellidoPaterno.trim()[0] ?? ''}`.toUpperCase())
const rfcValido = computed(() => RFC.test(limpiarRfc(form.rfc)))
const curpValida = computed(() => CURP.test(limpiarCurp(form.curp)))

// -- Servicios -----------------------------------------------------------------------------
const nuevoServicio = ref('')
const sugerencias = computed(() => sugerenciasServicios(nombreEspecialidad.value))
/** Quien escribe «www.clinica.com» no tiene que saber de https://. */
function completarWeb() {
  const v = form.paginaWeb.trim()
  form.paginaWeb = v && !/^https?:\/\//i.test(v) ? `https://${v}` : v.replace(/^http:\/\//i, 'https://')
}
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

// -- Domicilios de trabajo -----------------------------------------------------------------
function alternarLugar(campo: 'atiendeConsultorio' | 'atiendeInstitucion') {
  form[campo] = !form[campo]
  if (campo === 'atiendeConsultorio' && form.atiendeConsultorio && !form.consultorios.length) agregarConsultorio()
}
function agregarConsultorio() {
  const c = consultorioVacio()
  // Prellenado útil: su WhatsApp y, si ya hay un domicilio, el mismo municipio.
  c.municipioId = form.consultorios[0]?.municipioId ?? form.municipioTrabajoId ?? ''
  c.whatsapp = form.whatsappMismo ? form.celular : form.whatsapp
  form.consultorios.push(c)
}
function quitarConsultorio(i: number) {
  form.consultorios.splice(i, 1)
  fachadas.value.splice(i, 1)
  form.consultoriosPublicos = form.consultoriosPublicos.filter(x => x !== i).map(x => (x > i ? x - 1 : x))
}

/** Domicilios capturados, para elegir cuáles aparecen en el directorio. */
const domicilios = computed(() => [
  ...(form.atiendeInstitucion && form.institucion.trim()
    ? [{
        clave: 'institucion', icono: 'i-lucide-hospital', titulo: form.institucion.trim(), elegido: form.mostrarInstitucion,
        direccion: [form.direccionTrabajo, form.coloniaTrabajo, nombreMunicipio(form.municipioTrabajoId)].filter(Boolean).join(', '),
      }]
    : []),
  ...(form.atiendeConsultorio
    ? form.consultorios.map((c, i) => ({
        clave: `c${i}`, icono: 'i-lucide-stethoscope', elegido: form.consultoriosPublicos.includes(i),
        titulo: c.nombre.trim() || (form.consultorios.length > 1 ? `Consultorio particular ${i + 1}` : 'Consultorio particular'),
        direccion: [c.direccion, c.colonia, nombreMunicipio(c.municipioId)].filter(Boolean).join(', '),
        fachada: !!fachadas.value[i],
      }))
    : []),
])
function alternarDomicilio(clave: string) {
  if (clave === 'institucion') {
    form.mostrarInstitucion = !form.mostrarInstitucion
    return
  }
  const i = Number(clave.slice(1))
  form.consultoriosPublicos = form.consultoriosPublicos.includes(i) ? form.consultoriosPublicos.filter(x => x !== i) : [...form.consultoriosPublicos, i].sort()
}
function elegirDirectorio(valor: boolean) {
  if (form.apareceDirectorio === valor) return
  form.apareceDirectorio = valor
  // Cambia la lista de pasos (la ficha entra o sale): lo de después hay que volver a recorrerlo.
  const aqui = indice('directorio')
  alcanzado.value = Math.min(alcanzado.value, aqui)
  completos.value = new Set([...completos.value].filter(i => i < aqui))
  // Con un solo domicilio no hay nada que elegir.
  if (valor && domicilios.value.length === 1) alternarDomicilio(domicilios.value[0]!.clave)
}

// -- Aceptaciones finales -------------------------------------------------------------------
// En las Jornadas muchos no veían las casillas: si tocan «Enviar» sin marcarlas, se les lleva al
// bloque, se resalta en rojo, se sacude y se dice cuántas faltan (también en la barra del botón).
const aceptaciones = computed(() => [
  ...(form.apareceDirectorio
    ? [{ campo: 'autorizaPublicar' as const, texto: 'Autorizo que la Federación publique en el directorio médico mi nombre, foto, especialidad, servicios y los domicilios que elegí, con su horario y teléfonos.' }]
    : []),
  { campo: 'aceptaAviso' as const, texto: '' },
])
const faltanAceptaciones = computed(() => aceptaciones.value.filter(a => !form[a.campo]))
const avisarAceptaciones = ref(false)
const sacudiendo = ref(false)
const bloqueAcepto = useTemplateRef<HTMLElement>('bloqueAcepto')
const bloqueVisible = useElementVisibility(bloqueAcepto, { threshold: 0.5 })
const recordarAceptaciones = computed(() => pasoId.value === 'enviar' && !enviado.value && faltanAceptaciones.value.length > 0)
const textoFaltan = computed(() => (faltanAceptaciones.value.length > 1 ? `Falta marcar ${faltanAceptaciones.value.length} casillas` : 'Falta marcar una casilla'))
const toast = useToast()
async function llevarAAceptaciones() {
  avisarAceptaciones.value = true
  const n = faltanAceptaciones.value.length
  toast.add({
    id: 'faltan-aceptaciones',
    title: n > 1 ? `Faltan ${n} casillas por marcar` : 'Falta una casilla por marcar',
    description: 'Márquelas al final del formulario para poder enviar sus datos.',
    color: 'warning',
    icon: 'i-lucide-hand',
  })
  await nextTick()
  bloqueAcepto.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  sacudiendo.value = false
  requestAnimationFrame(() => (sacudiendo.value = true))
  setTimeout(() => (sacudiendo.value = false), 700)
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
  const aparece = form.apareceDirectorio === true
  const institucion = form.atiendeInstitucion
  const consultorios = form.atiendeConsultorio ? form.consultorios : []
  return {
    titulo: form.titulo, nombre: form.nombre, apellidoPaterno: form.apellidoPaterno, apellidoMaterno: form.apellidoMaterno,
    rfc: form.rfc, curp: form.curp,
    cedula: form.cedula,
    especialidadId: esEspecialista.value && form.especialidad !== OTRA ? form.especialidad : null,
    especialidadOtra: form.especialidad === OTRA ? form.especialidadOtra : null,
    subespecialidadId: form.subespecialidadId || null, cedulaEspecialidad: esEspecialista.value ? form.cedulaEspecialidad : null,
    certConsejo: form.certConsejo,
    ...(form.certConsejo
      ? { certConsejoNombre: form.certConsejoNombre, certConsejoFolio: form.certConsejoFolio, certConsejoVigencia: form.certConsejoVigencia }
      : { certConsejoNombre: null, certConsejoFolio: null, certConsejoVigencia: null }),
    certCmm: form.certCmm,
    ...(form.certCmm ? { certCmmFolio: form.certCmmFolio, certCmmVigencia: form.certCmmVigencia } : { certCmmFolio: null, certCmmVigencia: null }),
    correo: form.correo, celular: form.celular, whatsapp: form.whatsappMismo ? null : form.whatsapp,
    ...(institucion
      ? { institucion: form.institucion, cargo: form.cargo, municipioTrabajoId: form.municipioTrabajoId || null, direccionTrabajo: form.direccionTrabajo, coloniaTrabajo: form.coloniaTrabajo, codigoPostalTrabajo: form.codigoPostalTrabajo }
      : { institucion: null, cargo: null, municipioTrabajoId: null, direccionTrabajo: null, coloniaTrabajo: null, codigoPostalTrabajo: null }),
    consultorios: consultorios.map(({ horario, ...c }) => ({ ...c, horario: horarioTexto(horario) || null })),
    apareceDirectorio: form.apareceDirectorio as boolean,
    mostrarInstitucion: aparece && institucion && !!form.institucion.trim() && form.mostrarInstitucion,
    consultoriosPublicos: aparece ? form.consultoriosPublicos.filter(i => i < consultorios.length) : [],
    colegio: form.colegio || null,
    servicios: aparece ? form.servicios : [], semblanza: aparece ? form.semblanza : null,
    paginaWeb: aparece ? form.paginaWeb || null : null,
    aceptaAviso: form.aceptaAviso, autorizaPublicar: aparece && form.autorizaPublicar, sitioWeb: form.sitioWeb || undefined,
  }
}

const CAMPOS: Record<IdPaso, string[]> = {
  personales: ['titulo', 'nombre', 'apellidoPaterno', 'apellidoMaterno', 'rfc', 'curp'],
  profesion: ['colegio', 'cedula', 'especialidadId', 'especialidadOtra', 'subespecialidadId', 'cedulaEspecialidad', 'certConsejo', 'certConsejoNombre', 'certConsejoFolio', 'certConsejoVigencia', 'certCmm', 'certCmmFolio', 'certCmmVigencia'],
  contacto: ['correo', 'celular', 'whatsapp'],
  trabajo: ['institucion', 'cargo', 'municipioTrabajoId', 'direccionTrabajo', 'coloniaTrabajo', 'codigoPostalTrabajo', 'consultorios'],
  directorio: ['apareceDirectorio', 'mostrarInstitucion', 'consultoriosPublicos'],
  ficha: ['servicios', 'semblanza', 'paginaWeb'],
  enviar: ['aceptaAviso', 'autorizaPublicar'],
}

function aErrores(issues: { path: PropertyKey[], message: string }[]) {
  const e: Record<string, string> = {}
  for (const i of issues) e[i.path.map(String).join('.')] ??= i.message
  return e
}

/** Valida el paso actual; devuelve true si se puede avanzar. */
function validarPaso(id: IdPaso): boolean {
  const mascara = Object.fromEntries(CAMPOS[id].map(c => [c, true])) as Record<string, true>
  const r = registroDirectorioBase.pick(mascara as never).safeParse(datos())
  const e = r.success ? {} : aErrores(r.error.issues)
  if (id === 'profesion') {
    if (!form.colegio) e.colegio = 'Elija su colegio'
    if (!form.especialidad) e.especialidadId = 'Elija su especialidad (o «Medicina general»)'
    if (form.especialidad === OTRA && !form.especialidadOtra.trim()) e.especialidadOtra = 'Escriba su especialidad'
    if (form.certConsejo && !form.certConsejoNombre.trim()) e.certConsejoNombre = 'Escriba el nombre del consejo'
    if (form.certConsejo && !form.certConsejoVigencia) e.certConsejoVigencia = 'Indique hasta cuándo está vigente'
    if (form.certCmm && !form.certCmmVigencia) e.certCmmVigencia = 'Indique hasta cuándo está vigente'
  }
  if (id === 'trabajo') {
    if (!form.atiendeConsultorio && !form.atiendeInstitucion) e.lugar = 'Elija dónde trabaja'
    if (form.atiendeInstitucion) {
      if (!form.institucion.trim()) e.institucion = 'Escriba el nombre del hospital o institución'
      if (!form.municipioTrabajoId) e.municipioTrabajoId = 'Elija el municipio'
      if (!form.direccionTrabajo.trim()) e.direccionTrabajo = 'Escriba la calle y el número'
    }
  }
  if (id === 'directorio') {
    if (form.apareceDirectorio === null) e.apareceDirectorio = 'Elija una opción'
    else if (form.apareceDirectorio && !domicilios.value.some(d => d.elegido)) e.consultoriosPublicos = 'Elija qué domicilio aparecerá en el directorio'
  }
  if (id === 'enviar' && form.apareceDirectorio && !form.autorizaPublicar) e.autorizaPublicar = 'Debe autorizar la publicación de su ficha'
  errores.value = e
  return !Object.keys(e).length
}

async function subir() {
  await nextTick()
  tarjeta.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function irA(i: number) {
  if (i < 0 || i > alcanzado.value || i === paso.value) return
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
  if (pasoId.value === 'enviar' && faltanAceptaciones.value.length) {
    errores.value = {}
    await llevarAAceptaciones()
    return
  }
  if (!validarPaso(pasoId.value)) {
    await nextTick()
    document.querySelector('[aria-invalid="true"], .text-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  completos.value.add(paso.value)
  if (paso.value < PASOS.value.length - 1) {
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
    const claves = Object.keys(errores.value)
    const primero = PASOS.value.findIndex(p => CAMPOS[p.id].some(campo => claves.some(k => k === campo || k.startsWith(`${campo}.`))))
    if (primero >= 0 && primero !== paso.value) {
      const e = errores.value
      irA(primero)
      errores.value = e
    }
    return
  }
  enviando.value = true
  try {
    const cuerpo = new FormData()
    cuerpo.append('datos', JSON.stringify(datos()))
    if (foto.value) cuerpo.append('foto', foto.value, 'foto.jpg')
    if (form.atiendeConsultorio) {
      form.consultorios.forEach((_, i) => {
        const f = fachadas.value[i]
        if (f) cuerpo.append(`fachada${i}`, f, `fachada${i}.jpg`)
      })
    }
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
      alcanzado.value = Math.min(b.alcanzado ?? 0, PASOS.value.length - 1)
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
const fecha = (f: string) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '')
const resumen = computed(() => {
  const certificacion = (tiene: boolean, partes: string[]) => (tiene ? partes.filter(Boolean).join(' · ') : 'No')
  const filas: { paso: IdPaso, etiqueta: string, valor: string }[] = [
    { paso: 'personales', etiqueta: 'RFC', valor: limpiarRfc(form.rfc) },
    { paso: 'personales', etiqueta: 'CURP', valor: limpiarCurp(form.curp) },
    { paso: 'profesion', etiqueta: 'Colegio', valor: catalogos.value?.colegios.find(c => c.slug === form.colegio)?.nombre ?? '' },
    { paso: 'profesion', etiqueta: 'Cédula profesional', valor: form.cedula },
    ...(esEspecialista.value ? [{ paso: 'profesion' as const, etiqueta: 'Cédula de especialidad', valor: form.cedulaEspecialidad || 'No la registró' }] : []),
    { paso: 'profesion', etiqueta: 'Cert. de consejo', valor: certificacion(form.certConsejo, [form.certConsejoNombre, form.certConsejoFolio && `núm. ${form.certConsejoFolio}`, form.certConsejoVigencia && `vigente hasta el ${fecha(form.certConsejoVigencia)}`]) },
    { paso: 'profesion', etiqueta: 'Certificación CMM', valor: certificacion(form.certCmm, [form.certCmmFolio && `núm. ${form.certCmmFolio}`, form.certCmmVigencia && `vigente hasta el ${fecha(form.certCmmVigencia)}`]) },
    { paso: 'contacto', etiqueta: 'Correo', valor: form.correo },
    { paso: 'contacto', etiqueta: 'Teléfono', valor: form.celular },
    ...domicilios.value.map(d => ({ paso: 'trabajo' as const, etiqueta: d.clave === 'institucion' ? 'Institución' : 'Consultorio', valor: `${d.titulo}\n${d.direccion}${'fachada' in d && d.fachada ? '\nCon foto de la fachada' : ''}` })),
    {
      paso: 'directorio', etiqueta: 'Directorio médico',
      valor: form.apareceDirectorio ? `Sí, con: ${domicilios.value.filter(d => d.elegido).map(d => d.titulo).join(', ')}` : 'No aparecerá',
    },
  ]
  if (form.apareceDirectorio) {
    filas.push(
      { paso: 'ficha', etiqueta: 'Servicios', valor: form.servicios.length ? form.servicios.slice(0, 4).join(', ') + (form.servicios.length > 4 ? ` y ${form.servicios.length - 4} más` : '') : 'Sin registrar' },
      { paso: 'ficha', etiqueta: 'Sitio web', valor: form.paginaWeb || 'Sin sitio web' },
    )
  }
  return filas
})
</script>

<style scoped>
.paso-adelante-enter-active, .paso-adelante-leave-active,
.paso-atras-enter-active, .paso-atras-leave-active { transition: opacity 180ms ease, transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1); }
.paso-adelante-enter-from { opacity: 0; transform: translateX(16px); }
.paso-adelante-leave-to { opacity: 0; transform: translateX(-16px); }
.paso-atras-enter-from { opacity: 0; transform: translateX(-16px); }
.paso-atras-leave-to { opacity: 0; transform: translateX(16px); }
.aviso-enter-active, .aviso-leave-active { transition: opacity 160ms ease, transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1); }
.aviso-enter-from, .aviso-leave-to { opacity: 0; transform: translateY(6px); }
/* Sacudida corta del bloque de aceptaciones cuando intenta enviar sin marcarlas. */
.sacudir { animation: sacudir 420ms cubic-bezier(0.36, 0.07, 0.19, 0.97); }
@keyframes sacudir {
  20%, 60% { transform: translateX(-6px); }
  40%, 80% { transform: translateX(6px); }
}
@media (prefers-reduced-motion: reduce) {
  .sacudir { animation: none; }
  .paso-adelante-enter-active, .paso-adelante-leave-active, .paso-atras-enter-active, .paso-atras-leave-active { transition: opacity 120ms ease; }
  .paso-adelante-enter-from, .paso-adelante-leave-to, .paso-atras-enter-from, .paso-atras-leave-to { transform: none; }
}
</style>

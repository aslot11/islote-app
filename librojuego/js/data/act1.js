/**
 * Base de Datos Narrativa - Acto I (Versión Demo Gratuita Unificada)
 * - scene_01: "El Espejo de las Gemelas" (archivos 1.1 a 1.8)
 * - scene_02: "La Caída e Infección de IsloTé" (4 pasos: archivos 2.1 a 2.4 + Paywall)
 * El motor busca primero <numero>.mp4 en la raíz del repositorio y usa <numero>.jpg como respaldo.
 */
 (function (global) {
  "use strict";

  const MEDIA_BASE_URL = "https://raw.githubusercontent.com/aslot11/terminal-transmedia1/main";

  const scene_01 = {
    id: "scene_01",
    act: 1,
    title: "El Espejo de las Gemelas",
    steps: [
      {
        /* PLANO 1: El Invernadero Dorado */
        media: `${MEDIA_BASE_URL}/1.1`,
        speaker: "Narrador",
        text: "«Antes de que el hierro y la piedra silenciaran tu mundo, el laboratorio real de IsloTé olía a lavanda fresca, canela molida y tierra tras la lluvia...»"
      },
      {
        /* PLANO 2: El Retrato Familiar */
        media: `${MEDIA_BASE_URL}/1.2`,
        speaker: "Narrador",
        text: "«...Eras la sombra luminosa de tu hermana gemela: dos ramas del mismo árbol jugando a ser alquimistas entre anaqueles de roble.»"
      },
      {
        /* PLANO 3: La Flor de la Gemela Buena */
        media: `${MEDIA_BASE_URL}/1.3`,
        speaker: "Gemela Buena",
        text: "«¡Mira esta flor, hermana! Papá dice que si destilamos sus pétalos a fuego lento, su aroma puede calmar la peor de las fiebres.»"
      },
      {
        /* PLANO 4: La Réplica Alquímica */
        media: `${MEDIA_BASE_URL}/1.4`,
        speaker: "Protagonista",
        text: "«Eso es solo el principio. Si añadimos raíz de salvia silvestre antes de cerrar el alambique, el aceite no solo calma la fiebre... penetra en la carne y cura la raíz del dolor. Mírame.»"
      },
      {
        /* PLANO 5: Detalle de la Destilación */
        media: `${MEDIA_BASE_URL}/1.5`,
        speaker: "Narrador",
        text: "«Tus manos, aún jóvenes y libres de cicatrices, se mueven con una precisión instintiva. El aceite dorado cae gota a gota dentro de la fiala de cristal, brillando con destellos ámbar bajo la luz dorada de la mañana.»"
      },
      {
        /* PLANO 6: Plano Subjetivo (El Elixir) */
        media: `${MEDIA_BASE_URL}/1.6`,
        speaker: "Narrador",
        text: "«El extracto está listo. Sostienes el pequeño frasco tibio entre tus dedos mientras tu hermana te observa con admiración sincera. Es el momento de decidir qué hacer con tu creación.»"
      }
    ],
    choices: [
      {
        text: "«¡Mira, padre! He descubierto cómo duplicar el poder del elixir antes que nadie.»",
        effects: {
          ego: 15,
          inclinacionAlquimia: 10,
          rencor: 0
        },
        nextScene: "scene_1_choice_A"
      },
      {
        text: "«Toma, hermana. Lo he preparado para ti... por si algún día necesitas recordar este olor.»",
        effects: {
          afectoFraternal: 15,
          cordura: 5,
          rencor: -5
        },
        nextScene: "scene_1_choice_B"
      }
    ]
  };

  /* OPCIÓN A: Plano Resultado A (1.7) */
  const scene_1_choice_A = {
    id: "scene_1_choice_A",
    act: 1,
    title: "El Espejo de las Gemelas — Orgullo Alquímico",
    steps: [
      {
        media: `${MEDIA_BASE_URL}/1.7`,
        speaker: "Protagonista",
        text: "«¡Mira, padre! He descubierto cómo duplicar el poder del elixir antes que nadie.»"
      },
      {
        media: `${MEDIA_BASE_URL}/1.7`,
        speaker: "Narrador",
        text: "«Tu padre alza la mirada de sus tomos y sonríe con orgullo, alabando tu brillante destreza. Tu hermana aplaude sin un ápice de envidia. Un cálido destello de ambición se prende en tu pecho: has probado que eres la más inteligente de las dos.»"
      }
    ],
    nextScene: "scene_02"
  };

  /* OPCIÓN B: Plano Resultado B (1.8) */
  const scene_1_choice_B = {
    id: "scene_1_choice_B",
    act: 1,
    title: "El Espejo de las Gemelas — Vínculo Fraternal",
    steps: [
      {
        media: `${MEDIA_BASE_URL}/1.8`,
        speaker: "Protagonista",
        text: "«Toma, hermana. Lo he preparado para ti... por si algún día necesitas recordar este olor.»"
      },
      {
        media: `${MEDIA_BASE_URL}/1.8`,
        speaker: "Narrador",
        text: "«Tu hermana contempla el pequeño frasco dorado con los ojos iluminados y te abraza con fuerza. Promete guardarlo siempre a su lado. El perfume dulce de la lavanda sella una complicidad perfecta... una promesa que el tiempo se encargará de destrozar.»"
      }
    ],
    nextScene: "scene_02"
  };

  /* ESCENA 2 RECORTADA A 4 PASOS: Cierre del Acto I + Disparador de Paywall */
  const scene_02 = {
    id: "scene_02",
    act: 1,
    title: "La Caída e Infección de IsloTé",
    bgm: "audio/bgm_dark_forest_gothic.mp3",
    mood: "toxic",
    steps: [
      {
        /* PLANO 1: Las Murallas / Excursión */
        media: `${MEDIA_BASE_URL}/2.1`,
        speaker: "Narrador",
        text: "A los trece años, la afección primigenia contaminó los cultivos. Tus padres alzaron murallas para aislar a los enfermos 'por la seguridad del reino'. Pero durante una expedición botánica, tu ambición te llevó más allá del sendero..."
      },
      {
        /* PLANO 2: La Mordedura */
        media: `${MEDIA_BASE_URL}/2.2`,
        speaker: "Narrador",
        text: "Estiraste los dedos hacia la Belladona de Sombras... pero de la penumbra brotó una sombra espasmódica. Dientes afilados hundiéndose en tu carne."
      },
      {
        /* PLANO 3: Venas Oscuras */
        media: `${MEDIA_BASE_URL}/2.3`,
        speaker: "Narrador",
        text: "¡Un grito sordo! Bajo tu piel, venas oscuras avanzaron como raíces emponzoñadas. La peste había entrado en tu sangre."
      },
      {
        /* PLANO 4: Puerta de la Torre */
        media: `${MEDIA_BASE_URL}/2.4`,
        speaker: "Narrador",
        text: "Asustados por el contagio, tus padres te recluyeron en la torre alta. El sonido seco del cerrojo de hierro cerrándose desde fuera marcó el fin de tu libertad y el inicio de la penumbra."
      }
    ],
    decision: {
      prompt: "Con el portazo resonando en la torre y la fiebre ardiendo en tu muñeca, ¿cuál es tu primer impulso?",
      triggersPaywall: true,
      options: [
        {
          id: "opt_patear_puerta",
          label: "Patear la puerta y jurar venganza («¡No dejaré que me encerréis como a una apestada!»).",
          effects: { cordura: -10, rencor: 15, paranoia: 15 },
          triggersPaywall: true
        },
        {
          id: "opt_llorar_rincon",
          label: "Abrazar tus rodillas en el rincón («¿Por qué me habéis olvidado...?»).",
          effects: { cordura: -5, vulnerabilidad: 15, afectoFraternal: 5 },
          triggersPaywall: true
        }
      ]
    }
  };

  const ACT1_SCENES = {
    scene_01,
    scene_1: scene_01,
    scene_1_choice_A,
    scene_1_choice_B,
    scene_02,
    scene_2: scene_02
  };

  global.scene_01 = scene_01;
  global.scene_02 = scene_02;
  global.ACT1_SCENES = ACT1_SCENES;
})(window);
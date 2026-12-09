/**
 * Gestor de Estado Global (gameState) para "IsloTé: El Peso del Olvido"
 * Incluye control de versión completa (isFullVersionUnlocked), cálculo de
 * Arquetipo Activo tras el Acto I y helpers globales getState / updateState / calculateArchetype.
 */
 (function (global) {
  "use strict";

  const UNLOCK_STORAGE_KEY = "islote_full_version_unlocked_v1";
  const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));

  const INITIAL_STATS = {
    cordura: 100,
    rencor: 0,
    afectoFraternal: 50,
    ego: 0,
    inclinacionAlquimia: 0,
    controlAlquimico: 0,
    paranoia: 0,
    alianzaRata: 0,
    vulnerabilidad: 0
  };

  function readSavedUnlock() {
    try {
      return localStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
    } catch (_) {
      return false;
    }
  }

  const gameState = {
    ...INITIAL_STATS,
    isFullVersionUnlocked: readSavedUnlock(),
    finalAct1Archetype: null,
    currentSceneId: "scene_01",
    currentStepIndex: 0,
    decisionHistory: [],

    /**
     * Aplica modificaciones numéricas de una decisión y acota entre 0% y 100%.
     */
    applyEffects(effects = {}) {
      Object.entries(effects).forEach(([key, delta]) => {
        if (typeof delta !== "number") return;
        const currentValue = typeof this[key] === "number" ? this[key] : 0;
        this[key] = clamp(currentValue + delta, 0, 100);
      });
    },

    /**
     * Desbloquea la versión completa (Actos II, III y IV) y persiste el estado.
     */
    unlockFullVersion() {
      this.isFullVersionUnlocked = true;
      try {
        localStorage.setItem(UNLOCK_STORAGE_KEY, "true");
      } catch (_) {}
    },

    /**
     * Evalúa el Arquetipo Psicológico Activo en tiempo real (incluye cierre del Acto I).
     */
    getActiveArchetype() {
      const totalAlchemy = Math.max(this.inclinacionAlquimia, this.controlAlquimico);

      if (this.rencor > 60 && totalAlchemy > 50) {
        return {
          name: "Reina del Caos / Tirana",
          description: "El odio destilado en toxinas guía cada paso hacia la venganza."
        };
      }

      if (this.cordura < 40 && this.paranoia > 50) {
        return {
          name: "Mente Paranoica / Disociada",
          description: "Las sombras del castillo susurran traiciones en cada rincón."
        };
      }

      if (this.rencor >= 20 && this.controlAlquimico >= 15) {
        return {
          name: "Mente Vengativa",
          description: "La rabia del encierro y el dominio alquímico convergen en un arma silenciosa."
        };
      }

      if (this.paranoia >= 15 && this.cordura < 95) {
        return {
          name: "Víctima Paranoica",
          description: "Convencida del abandono, tu mente teje sombras y represalias desde la torre."
        };
      }

      if (this.afectoFraternal > 60 && this.rencor < 30) {
        return {
          name: "Víctima Trágica",
          description: "El vínculo con tu gemela resiste incluso bajo el peso del encierro."
        };
      }

      if (this.ego >= 15 && totalAlchemy >= 10) {
        return {
          name: "Mente Orgullosa / Ambiciosa",
          description: "La sed de reconocimiento y dominio alquímico empieza a definir tus pasos."
        };
      }

      return {
        name: "Alquimista en Umbral",
        description: "La balanza psicológica aún oscila entre el afecto y el resentimiento."
      };
    },

    /**
     * Evaluación automática del final al concluir la Escena 15.
     */
    evaluateFinalEnding() {
      const totalAlchemy = Math.max(this.inclinacionAlquimia, this.controlAlquimico);

      if (this.rencor > 60 && this.cordura < 50) {
        return {
          code: "FINAL A",
          targetSceneId: "scene_16_final_A",
          title: "El Rencor Inquebrantable",
          description:
            "Guerra abierta y negación absoluta. Ni siquiera ante la ruina del castillo aceptas el sacrificio de tu sangre; el veneno ya es tu única corona."
        };
      }

      if (this.cordura < 35 && this.afectoFraternal > 40) {
        return {
          code: "FINAL B",
          targetSceneId: "scene_16_final_B",
          title: "El Colapso Psicológico",
          description:
            "Catatonia trágica y culpa aplastante. Al comprender que tu hermana buscaba tu cura mientras tú destruías el reino, la mente se quiebra para siempre."
        };
      }

      if (totalAlchemy > 50 && this.ego > 40) {
        return {
          code: "FINAL C",
          targetSceneId: "scene_16_final_C",
          title: "El Pacto Tenebroso",
          description:
            "Aceptación fría y tregua transmedia. Dominas la ciencia oscura con lucidez calculadora y reclaman juntas el control sobre un IsloTé transformado."
        };
      }

      const scores = [
        {
          weight: this.rencor + (100 - this.cordura),
          result: {
            code: "FINAL A",
            targetSceneId: "scene_16_final_A",
            title: "El Rencor Inquebrantable",
            description:
              "El resentimiento acumulado impide cualquier reconciliación en los aposentos reales."
          }
        },
        {
          weight: (100 - this.cordura) + this.afectoFraternal,
          result: {
            code: "FINAL B",
            targetSceneId: "scene_16_final_B",
            title: "El Colapso Psicológico",
            description:
              "El peso de la verdad y el afecto residual desbordan una mente llevada al límite."
          }
        },
        {
          weight: totalAlchemy + this.ego,
          result: {
            code: "FINAL C",
            targetSceneId: "scene_16_final_C",
            title: "El Pacto Tenebroso",
            description:
              "El orgullo alquímico impone una tregua gélida sobre las cenizas del pasado."
          }
        }
      ];

      scores.sort((a, b) => b.weight - a.weight);
      return scores[0].result;
    },

    /**
     * Restaura el estado inicial de partida (conservando isFullVersionUnlocked).
     */
    reset() {
      const unlocked = this.isFullVersionUnlocked;
      Object.assign(this, INITIAL_STATS);
      this.isFullVersionUnlocked = unlocked;
      this.finalAct1Archetype = null;
      this.currentSceneId = "scene_01";
      this.currentStepIndex = 0;
      this.decisionHistory = [];
    }
  };

  // Helpers globales compatibles con la especificación
  global.gameState = gameState;
  global.getState = () => gameState;
  global.updateState = (effects) => gameState.applyEffects(effects);
  global.calculateArchetype = (st = gameState) => st.getActiveArchetype().name;
})(window);
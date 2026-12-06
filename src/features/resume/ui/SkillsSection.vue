<script setup lang="ts">
import { skills } from '../data/skills';

defineProps<{
  heading: string;
}>();
</script>

<template>
  <section class="skills" aria-labelledby="skills-heading">
    <div class="skills__heading">
      <h2 id="skills-heading">{{ heading }}</h2>
    </div>
    <div class="skills__rule" />
    <ul class="skills__list" role="list">
      <li v-for="skill in skills" :key="skill" class="skills__chip">
        {{ skill }}
      </li>
    </ul>
  </section>
</template>

<style scoped>
.skills {
  margin-top: clamp(40px, 6vw, 64px);
}

.skills__heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: clamp(4px, 1vw, 12px);
}

.skills__heading h2 {
  margin: 0;
  color: color-mix(in srgb, var(--color-text) 72%, transparent);
  font-size: 14px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.skills__rule {
  height: 1px;
  margin-bottom: clamp(16px, 2.5vw, 20px);
  background: linear-gradient(
    to right,
    transparent,
    var(--color-divider) 48px,
    var(--color-divider) calc(100% - 48px),
    transparent
  );
}

.skills__list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.skills__chip {
  padding: 4px 12px;
  border-radius: var(--radius-md);
  background: var(--chip-bg);
  color: var(--chip-fg);
  font-size: 12.5px;
}

@media screen and (width <= 640px) {
  .skills__list {
    gap: 4px;
  }

  .skills__chip {
    padding: 4px 8px;
    font-size: 11px;
  }
}

@media print {
  .skills {
    margin-top: 26px;
  }

  .skills__heading,
  .skills__rule {
    break-after: avoid;
  }

  .skills__list {
    gap: 6px;
  }
}

@media (forced-colors: active) {
  .skills__rule {
    background: CanvasText;
  }

  .skills__chip {
    border: 1px solid CanvasText;
  }
}
</style>

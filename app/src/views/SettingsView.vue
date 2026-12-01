<script setup lang="ts">
import { DEFAULT_DAY_REMINDER_TIME, roundToQuarterHour } from '@oopsforgot/shared';
import { ChevronRight } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatTime } from '../format';
import SheetLine from '../items/SheetLine.vue';
import { INPUT, SECTION_TITLE } from '../items/ui';
import { keepSavedTimeZone, timeZoneDiffers } from '../settings/timeZoneCheck';
import { browserTimeZone, useAuth } from '../stores/auth';
import { useProfileSave } from '../settings/profileSave';
import DateTimeInput from '../components/DateTimeInput.vue';
import PageHeader from '../components/PageHeader.vue';
import { dayReminderTime } from '../today';
import { setTheme, theme, THEMES } from '../theme';
import PushSettings from '../push/PushSettings.vue';
import CalendarFeed from '../settings/CalendarFeed.vue';
import { CONTACT_EMAIL } from '../contact';
import { usePushDevices } from '../push/devices';
import { keepPushOff, usePushOff } from '../push/pushOff';
import { useRoute } from 'vue-router';
import { BellOff } from '@lucide/vue';

const auth = useAuth();
const { t } = useI18n();
const route = useRoute();
// "Turn on notifications" elsewhere opens this page with the Notifications line open
const openLine = ref<string | null>(route.query.open === 'push' ? 'push' : null);
const pushOff = usePushOff();
const pushLine = ref<HTMLElement>();
function showPush() {
  openLine.value = 'push';
  pushLine.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
const here = browserTimeZone();
// The saved zone is always offered, even when the browser's list lacks it (Chrome has no plain "UTC").
const timeZones = computed(() => {
  const list = Intl.supportedValuesOf('timeZone');
  const saved = auth.profile?.time_zone;
  return saved && !list.includes(saved) ? [saved, ...list] : list;
});
const currencies = Intl.supportedValuesOf('currency');

const profile = computed(() => auth.profile);
const toggle = (line: string) => (openLine.value = openLine.value === line ? null : line);
const { error, redraw, save } = useProfileSave(openLine);

const dayTime = dayReminderTime;
function setDayTime(value: string) {
  if (value) void save({ day_reminder_time: roundToQuarterHour(value) });
}

/** How long Expired Items stay: 1 week, 1 month (the default), 3 or 6 months, 1 year, or never deleted. */
const CLEANUP = [7, 30, 90, 180, 365, null] as const;
const cleanupKey = (days: number | null) => (days === null ? 'never' : `d${days}`);
// a profile saved on the device before this setting existed: the default
const cleanupDays = computed(() =>
  profile.value?.expired_cleanup_days === undefined ? 30 : profile.value.expired_cleanup_days,
);

const devices = usePushDevices();
const lines = {
  push: () => {
    const n = devices.data.value?.length ?? 0;
    return n ? t('settings.pushOn', { n }, n) : t('settings.pushOff');
  },
  dayTime: () => formatTime(`${dayTime.value}:00`),
  timeZone: () => profile.value?.time_zone ?? '',
  currency: () => profile.value?.currency ?? '',
  cleanup: () => t(`settings.cleanup.${cleanupKey(cleanupDays.value)}`),
};
</script>

<template>
  <!-- the page wears the Item sheet's surface, so an opened row's darker block stands out the same way -->
  <div class="flex-1 bg-surface">
    <PageHeader :title="$t('settings.title')" />

    <div v-if="profile" class="mx-auto w-full max-w-xl px-1 pb-10">
      <section v-if="timeZoneDiffers" class="mx-3 mt-2 rounded-2xl border border-urgent-yellow bg-urgent-yellow/10 p-4">
        <h2 class="font-semibold">{{ $t('settings.tzTitle') }}</h2>
        <p class="mt-1 text-sm">{{ $t('settings.tzBody', { here, saved: profile.time_zone }) }}</p>
        <div class="mt-3 flex gap-2">
          <button
            type="button"
            class="rounded-full bg-accent px-4 py-1.5 font-semibold text-on-accent"
            @click="save({ time_zone: here })"
          >
            {{ $t('settings.useNew') }}
          </button>
          <button
            type="button"
            class="rounded-full border border-line px-4 py-1.5 font-semibold"
            @click="keepSavedTimeZone"
          >
            {{ $t('settings.keepOld') }}
          </button>
        </div>
      </section>

      <section
        v-if="pushOff"
        class="mx-3 mt-2 flex gap-3 rounded-2xl border border-urgent-yellow bg-urgent-yellow/10 p-4"
        aria-labelledby="push-off-heading"
      >
        <BellOff :size="20" class="mt-0.5 shrink-0 text-urgent-yellow-text" aria-hidden="true" />
        <div class="min-w-0 flex-1">
          <h2 id="push-off-heading" class="font-semibold">{{ $t('push.offTitle') }}</h2>
          <p class="mt-1 text-sm">{{ $t('push.offSettingsBody') }}</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-full bg-accent px-4 py-1.5 font-semibold text-on-accent"
              @click="showPush"
            >
              {{ $t('push.offTurnOn') }}
            </button>
            <button
              type="button"
              class="rounded-full border border-line px-4 py-1.5 font-semibold"
              @click="keepPushOff"
            >
              {{ $t('push.keepOff') }}
            </button>
          </div>
        </div>
      </section>

      <p
        v-if="error"
        role="alert"
        class="mx-3 mt-3 rounded-xl bg-urgent-red/10 p-3 text-sm font-medium text-urgent-red"
      >
        {{ $t(error) }}
      </p>

      <h2 :class="SECTION_TITLE">{{ $t('settings.sections.reminders') }}</h2>
      <div ref="pushLine" class="scroll-mt-4">
        <SheetLine
          :label="$t('push.section')"
          :value="lines.push()"
          :open="openLine === 'push'"
          @toggle="toggle('push')"
        >
          <template #value>
            <span class="inline-flex items-center gap-2">
              <span v-if="pushOff" class="h-2 w-2 rounded-full bg-urgent-yellow" :title="$t('settings.problem')" />{{
                lines.push()
              }}
            </span>
          </template>
          <PushSettings />
        </SheetLine>
      </div>
      <SheetLine
        :label="$t('settings.dayTime')"
        :value="lines.dayTime()"
        :open="openLine === 'dayTime'"
        @toggle="toggle('dayTime')"
      >
        <DateTimeInput
          :key="`time-${redraw}`"
          type="time"
          :step="900"
          :clearable="false"
          :model-value="dayTime"
          :aria-label="$t('settings.dayTime')"
          :placeholder="$t('settings.dayTime')"
          @update:model-value="setDayTime"
        />
        <p class="mt-2 text-sm text-muted">{{ $t('settings.dayTimeHint') }}</p>
        <button
          v-if="dayTime !== DEFAULT_DAY_REMINDER_TIME"
          type="button"
          class="mt-2 text-sm font-semibold text-accent"
          @click="setDayTime(DEFAULT_DAY_REMINDER_TIME)"
        >
          {{ $t('settings.backTo12') }}
        </button>
      </SheetLine>
      <SheetLine
        :label="$t('settings.timeZone')"
        :value="lines.timeZone()"
        :open="openLine === 'timeZone'"
        @toggle="toggle('timeZone')"
      >
        <select
          :key="`zone-${redraw}`"
          :value="profile.time_zone"
          :aria-label="$t('settings.timeZone')"
          :class="INPUT"
          @change="save({ time_zone: ($event.target as HTMLSelectElement).value }, true)"
        >
          <option v-for="z in timeZones" :key="z" :value="z">{{ z }}</option>
        </select>
        <p class="mt-2 text-sm text-muted">{{ $t('settings.timeZoneHint', { here }) }}</p>
      </SheetLine>

      <h2 :class="SECTION_TITLE">{{ $t('calendarFeed.section') }}</h2>
      <SheetLine
        :label="$t('calendarFeed.line')"
        :value="profile.calendar_token ? $t('calendarFeed.on') : $t('calendarFeed.off')"
        :open="openLine === 'calendar'"
        @toggle="toggle('calendar')"
      >
        <CalendarFeed />
      </SheetLine>

      <h2 :class="SECTION_TITLE">{{ $t('settings.sections.items') }}</h2>
      <SheetLine
        :label="$t('settings.cleanup.label')"
        :value="lines.cleanup()"
        :open="openLine === 'cleanup'"
        @toggle="toggle('cleanup')"
      >
        <fieldset class="grid grid-cols-2 gap-2">
          <legend class="sr-only">{{ $t('settings.cleanup.label') }}</legend>
          <label
            v-for="days in CLEANUP"
            :key="String(days)"
            class="flex cursor-pointer items-center justify-center rounded-xl border border-line bg-surface py-2 font-medium has-[:checked]:border-accent has-[:checked]:text-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
          >
            <input
              type="radio"
              name="cleanup"
              class="sr-only"
              :checked="cleanupDays === days"
              @change="save({ expired_cleanup_days: days })"
            />
            {{ $t(`settings.cleanup.${cleanupKey(days)}`) }}
          </label>
        </fieldset>
        <p class="mt-2 text-sm text-muted">{{ $t('settings.cleanup.hint') }}</p>
      </SheetLine>

      <h2 :class="SECTION_TITLE">{{ $t('settings.sections.money') }}</h2>
      <SheetLine
        :label="$t('settings.currency')"
        :value="lines.currency()"
        :open="openLine === 'currency'"
        @toggle="toggle('currency')"
      >
        <p class="mb-2 text-sm font-medium text-urgent-yellow-text">{{ $t('settings.currencyWarning') }}</p>
        <select
          :key="`currency-${redraw}`"
          :value="profile.currency"
          :aria-label="$t('settings.currency')"
          :class="INPUT"
          @change="save({ currency: ($event.target as HTMLSelectElement).value }, true)"
        >
          <option v-for="c in currencies" :key="c" :value="c">{{ c }}</option>
        </select>
      </SheetLine>

      <h2 :class="SECTION_TITLE">{{ $t('settings.sections.appearance') }}</h2>
      <SheetLine
        :label="$t('settings.theme')"
        :value="$t(`settings.themes.${theme}`)"
        :open="openLine === 'theme'"
        @toggle="toggle('theme')"
      >
        <fieldset class="flex gap-2">
          <legend class="sr-only">{{ $t('settings.theme') }}</legend>
          <label
            v-for="choice in THEMES"
            :key="choice"
            class="flex flex-1 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface py-2 font-medium has-[:checked]:border-accent has-[:checked]:text-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
          >
            <input
              type="radio"
              name="theme"
              class="sr-only"
              :value="choice"
              :checked="theme === choice"
              @change="setTheme(choice)"
            />
            {{ $t(`settings.themes.${choice}`) }}
          </label>
        </fieldset>
        <p class="mt-2 text-sm text-muted">{{ $t('settings.themeHint') }}</p>
      </SheetLine>

      <h2 :class="SECTION_TITLE">{{ $t('settings.sections.privacy') }}</h2>
      <RouterLink to="/privacy" class="flex items-center justify-between rounded-xl px-3 py-3 hover:bg-bg">
        <span>{{ $t('settings.privacyNotice') }}</span><ChevronRight :size="20" class="text-muted" aria-hidden="true" />
      </RouterLink>
      <section class="px-3 py-3" :aria-label="$t('login.copyTitle')">
        <h3 class="font-medium">{{ $t('login.copyTitle') }}</h3>
        <p class="mt-1 text-sm text-muted">{{ $t('login.copyBody', { contact: CONTACT_EMAIL }) }}</p>
      </section>
    </div>
  </div>
</template>

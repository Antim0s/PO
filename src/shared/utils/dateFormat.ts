import type { IsoDateTime } from '../../domain/types';

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

export function formatDateTimePl(iso: IsoDateTime): string {
    const timestamp = Date.parse(iso);
    if (Number.isNaN(timestamp)) {
        return iso;
    }
    return DATE_TIME_FORMATTER.format(new Date(timestamp));
}
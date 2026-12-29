/**
 * The public route table, with each page's SEO record.
 *
 * This is the only list of public routes. The router spreads it; the
 * prerender (scripts/prerender.ts) walks it to write one HTML file per page,
 * the sitemap, robots.txt and llms.txt; the runtime applies the same records on
 * navigation. Admin routes live in the router and are never indexed. Every
 * field reads the reactive site config when it is called, so a provisioned
 * build and a hydrated page both describe the owner's venue. Events have no
 * page of their own (the calendar expands in place), so they are listed on
 * /events and /tickets with an Event node each. No browser dependency here:
 * the prerender imports this under Node.
 */
import type { RouteRecordRaw } from 'vue-router'
import { esc } from '@apotome/archetype-shared/seo/index'
import * as b from '@apotome/archetype-shared/seo/bodies'
import { eventNodes, nameListNode } from '@apotome/archetype-shared/seo/nodes'
import { isPlaceholder } from '@apotome/archetype-shared/seo/siteConfig'
import { requireVariant } from '@apotome/archetype-shared/platform/variantGuard'
import { variantAtLeast } from '@apotome/archetype-shared/themes/tokens'
import { siteConfig as c, type EventItem } from './config/site.config'

const town = () => c.contact.address.split(',')[1]?.trim() ?? ''
const place = () => (town() ? `${c.brand} in ${town()}` : c.brand)
const portfolio = () => variantAtLeast(c.variant, 'portfolio')
const today = () => new Date().toISOString().slice(0, 10)
const upcoming = () => c.events.filter((e) => e.date >= today()).sort((a, z) => a.date.localeCompare(z.date))

function when(e: EventItem): string {
  const d = new Date(`${e.date}T12:00:00`)
  const day = Number.isNaN(d.getTime()) ? e.date : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  return [day, e.startTime ? `at ${e.startTime}` : '', e.doorsTime ? `(doors ${e.doorsTime})` : ''].filter(Boolean).join(' ')
}

function eventsBody(list: EventItem[], title?: string): string {
  if (!list.length) return ''
  return `<section>${b.h(2, title)}${list
    .map((e) => {
      const ticket = e.ticketUrl && !isPlaceholder(e.ticketUrl) ? `<p><a href="${esc(e.ticketUrl)}">Tickets</a></p>` : ''
      return `<article>${b.h(3, e.title)}<p>${esc(when(e))}${e.category ? `. ${esc(e.category)}` : ''}${e.priceLabel ? `. ${esc(e.priceLabel)}` : ''}${e.ageRestriction ? `. ${esc(e.ageRestriction)}` : ''}</p>${b.p(e.description || e.blurb)}${e.lineup?.length ? b.ul(e.lineup) : ''}${ticket}</article>`
    })
    .join('')}</section>`
}

function seriesBody(title?: string): string {
  const list = c.series.filter((s) => s.name)
  if (!list.length) return ''
  return `<section>${b.h(2, title)}${list.map((s) => `<article>${b.h(3, s.name)}${b.p(s.cadence)}${b.p(s.blurb)}</article>`).join('')}</section>`
}

function venueBody(title?: string): string {
  const v = c.venue
  const rows: Array<[string, string | undefined]> = [
    ['Capacity', v.capacity],
    ['Ages', v.ageRestrictions],
    ['Parking', v.parking],
    ['Accessibility', v.accessibility],
    ['Food and drink', v.foodAndDrink],
    ['Private events', v.rentalBlurb],
  ]
  const filled = rows.filter(([, val]) => val && val.trim())
  if (!filled.length) return ''
  return `<section>${b.h(2, title)}<dl>${filled.map(([k, val]) => `<dt>${esc(k)}</dt><dd>${esc(val!)}</dd>`).join('')}</dl></section>`
}

function lineupBody(): string {
  const list = c.performers.filter((p) => p.name)
  if (!list.length) return ''
  return `<section>${list.map((p) => `<article>${b.h(3, p.name)}${b.p(p.role)}${b.p(p.bio)}</article>`).join('')}</section>`
}

export const publicRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('./views/HomeView.vue'),
    meta: {
      seo: {
        description: () => {
          const next = upcoming()[0]
          return b.compose([c.blurb, next ? `Next up: ${next.title}` : undefined, `See what is on, get tickets and plan your visit${town() ? ` in ${town()}` : ''}`])
        },
        schema: ({ site }) => eventNodes(site, '/events', upcoming().slice(0, portfolio() ? 6 : 4)),
        body: () =>
          b.main(
            b.hero(c.brand, c.tagline, c.blurb),
            eventsBody(upcoming().slice(0, portfolio() ? 6 : 4), c.sections.events.title),
            b.story(c.story, c.sections.story.eyebrow),
            seriesBody(c.sections.series.title),
            b.testimonials(c.testimonials, c.sections.reviews.title),
            b.contact(c.contact, c.sections.contact.title),
          ),
      },
    },
  },
  {
    path: '/events',
    name: 'events',
    component: () => import('./views/EventsView.vue'),
    meta: {
      seo: {
        title: () => c.sections.eventsPage.title,
        description: () => {
          const names = b.listOf(upcoming().map((e) => e.title), 3)
          return b.compose([`Upcoming events at ${place()}${names ? `: ${names}` : ''}`, c.sections.eventsPage.subtitle])
        },
        schema: ({ site, path }) => eventNodes(site, path, upcoming()),
        body: () =>
          b.main(
            b.hero(c.sections.eventsPage.title, c.sections.eventsPage.eyebrow, c.sections.eventsPage.subtitle),
            eventsBody(upcoming(), c.sections.eventsPage.listTitle),
            seriesBody(c.sections.eventsPage.seriesTitle),
          ),
      },
    },
  },
  {
    path: '/visit',
    name: 'visit',
    component: () => import('./views/VisitView.vue'),
    meta: {
      seo: {
        title: () => c.sections.visitPage.title,
        description: () =>
          b.compose([
            `Visiting ${c.brand}${c.contact.address ? ` at ${c.contact.address}` : ''}: hours, parking, accessibility, food and drink`,
            c.sections.visitPage.subtitle,
          ]),
        image: () => c.photos.about.src || undefined,
        body: () =>
          b.main(
            b.hero(c.sections.visitPage.title, c.sections.visitPage.eyebrow, c.sections.visitPage.subtitle),
            venueBody(c.sections.visitPage.venueTitle),
            b.hours(c.hours, c.sections.visitPage.hoursTitle),
            b.contact(c.contact, c.sections.visitPage.contactTitle),
          ),
      },
    },
  },
  {
    path: '/tickets',
    name: 'tickets',
    component: () => import('./views/TicketsView.vue'),
    meta: {
      seo: {
        title: () => c.sections.ticketsPage.title,
        description: () => b.compose([`Tickets for events at ${place()}: prices, dates and where to buy`, c.sections.ticketsPage.subtitle, c.sections.ticketsPage.doorNote]),
        schema: ({ site, path }) => eventNodes(site, path, upcoming()),
        body: () =>
          b.main(
            b.hero(c.sections.ticketsPage.title, c.sections.ticketsPage.eyebrow, c.sections.ticketsPage.subtitle),
            b.p(c.sections.ticketsPage.doorNote),
            eventsBody(upcoming(), c.sections.ticketsPage.listTitle),
          ),
      },
    },
  },
  {
    // Always registered; the guard keeps it paid-only. Omitting the route
    // here would strand upgraded sites, whose variant only arrives after
    // this module has already been evaluated. Out of the index until then.
    path: '/lineup',
    name: 'lineup',
    component: () => import('./views/LineupView.vue'),
    beforeEnter: requireVariant('portfolio', () => c.variant),
    meta: {
      seo: {
        title: () => c.sections.lineupPage.title,
        description: () => {
          const names = b.listOf(c.performers.map((p) => p.name), 3)
          return b.compose([`The artists and company of ${place()}${names ? `: ${names}` : ''}`, c.sections.lineupPage.subtitle])
        },
        image: () => c.photos.about.src || undefined,
        noindex: () => !portfolio(),
        schema: ({ site, path }) => nameListNode(site, path, `${c.brand} lineup`, c.performers.map((p) => ({ name: p.name, description: p.role, image: p.image }))),
        body: () => b.main(b.hero(c.sections.lineupPage.title, c.sections.lineupPage.eyebrow, c.sections.lineupPage.subtitle), lineupBody()),
      },
    },
  },
  {
    path: '/gallery',
    name: 'gallery',
    component: () => import('./views/GalleryView.vue'),
    beforeEnter: requireVariant('portfolio', () => c.variant),
    meta: {
      seo: {
        title: () => c.sections.galleryPage.title,
        description: () => {
          const shots = b.listOf(c.photos.gallery.map((ph) => ph.alt?.toLowerCase()), 4)
          return b.compose([`Photos from past nights at ${place()}${shots ? `: ${shots}` : ''}`, c.tagline, c.blurb])
        },
        image: () => c.photos.about.src || undefined,
        noindex: () => !portfolio(),
        body: () => b.main(b.hero(c.sections.galleryPage.title, c.sections.galleryPage.eyebrow), b.photos(c.photos.gallery)),
      },
    },
  },
]

/** The catch-all: a real not-found page, noindex, never a redirect home. */
export const notFoundRoute: RouteRecordRaw = {
  path: '/:pathMatch(.*)*',
  name: 'not-found',
  component: () => import('./views/NotFoundView.vue'),
  meta: { seo: { title: 'Page not found', description: () => `That page is not on the ${c.brand} website.`, noindex: true } },
}

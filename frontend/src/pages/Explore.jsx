import { Search, SlidersHorizontal } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Field } from '../components/FormField'
import { EmptyState, ResourceState } from '../components/Feedback'
import Pagination from '../components/Pagination'
import ServiceCard from '../components/ServiceCard'
import { usePageTitle } from '../hooks/usePageTitle'
import { useResource } from '../hooks/useResource'
import { PageHeading } from '../layouts/Workspace'
import { apiPath } from '../services/api'

function Filters({ filters, catalog, onApply, onReset }) {
  const categories = [...new Set([...(catalog?.categories || []), filters.get('category')].filter(Boolean))]
  const cities = [...new Set([...(catalog?.cities || []), filters.get('city')].filter(Boolean))]

  function search(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    onApply(Object.fromEntries([...fields].map(([key, value]) => [key, value.trim()]).filter(([, value]) => value !== '')))
  }

  return (
    <form className="filters panel" onSubmit={search}>
      <div className="filters-title"><SlidersHorizontal size={19} aria-hidden="true" /><h2>Filter services</h2></div>
      <div className="filters-grid">
        <Field label="Service title"><input type="search" name="title" maxLength={150} placeholder="e.g. furniture repair" defaultValue={filters.get('title') || ''} /></Field>
        <Field label="Provider name"><input type="search" name="provider" maxLength={100} placeholder="Search by provider" defaultValue={filters.get('provider') || ''} /></Field>
        <Field label="Category">
          <select name="category" defaultValue={filters.get('category') || ''}>
            <option value="">All categories</option>
            {categories.map(category => <option key={category}>{category}</option>)}
          </select>
        </Field>
        <Field label="City">
          <select name="city" defaultValue={filters.get('city') || ''}>
            <option value="">All cities</option>
            {cities.map(city => <option key={city}>{city}</option>)}
          </select>
        </Field>
        <Field label="Minimum price (TND)"><input name="min_price" type="number" min="0" max="99999999.99" step="0.01" defaultValue={filters.get('min_price') || ''} /></Field>
        <Field label="Maximum price (TND)"><input name="max_price" type="number" min="0" max="99999999.99" step="0.01" defaultValue={filters.get('max_price') || ''} /></Field>
      </div>
      <div className="actions">
        <button className="button button--primary" type="submit"><Search size={17} aria-hidden="true" /> Search</button>
        <button className="button button--quiet" type="button" onClick={event => { event.currentTarget.form.reset(); onReset() }}>Clear filters</button>
      </div>
    </form>
  )
}

export default function Explore() {
  usePageTitle('Explore Services')
  const [parameters, setParameters] = useSearchParams()
  const criteria = new URLSearchParams(parameters)
  criteria.delete('page')
  const catalog = useResource('/catalog')
  const services = useResource(apiPath('/services', Object.fromEntries(parameters)))

  return (
    <div className="shell marketplace">
      <PageHeading title="Explore services">Find local offers published by EasyServ providers.</PageHeading>
      <Filters key={criteria.toString()} filters={criteria} catalog={catalog.data} onApply={setParameters} onReset={() => setParameters({})} />
      <section className="market-results" aria-label="Service results">
        {!services.data
          ? <ResourceState resource={services} label="Loading services…" />
          : (
            <>
              <p className="results-count" role="status">{services.data.total} {services.data.total === 1 ? 'service' : 'services'} found</p>
              {services.data.items.length
                ? <div className="service-grid">{services.data.items.map(service => <ServiceCard key={service.id} service={service} />)}</div>
                : <EmptyState icon={Search} title={criteria.size ? 'No services match your filters.' : 'No services published yet.'}>
                    {criteria.size ? 'Try a different title, category, or city.' : 'Check back when local providers have published listings.'}
                  </EmptyState>}
              <Pagination data={services.data} onPage={page => setParameters({ ...Object.fromEntries(criteria), page })} />
            </>
          )}
      </section>
    </div>
  )
}

import { CircleAlert, Compass, Info, MapPin, RefreshCw } from 'lucide-react'
import { usePlanner } from './hooks/usePlanner'
import { Planner } from './components/Planner'
import { NetworkMap } from './components/NetworkMap'
import { Results } from './components/Results'

export default function App() {
  const state = usePlanner()
  const selected = state.results?.recommendations[state.selectedIndex]
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <a href="/" className="brand" aria-label="MeetWhere home">
            <span className="brand-mark">
              <MapPin size={24} strokeWidth={2.5} />
            </span>
            <span>
              Meet<span className="brand-accent">Where</span>
            </span>
          </a>
          <span className="header-label">
            <Compass size={16} /> Built for Singapore
          </span>
        </div>
      </header>
      <main className="page-content">
        <section className="hero">
          <div className="hero-copy">
            <span className="hero-kicker">
              <span /> THE FAIRER WAY TO MEET
            </span>
            <h1>
              Different journeys.
              <br />
              <span>One fair destination.</span>
            </h1>
            <p>Find the best MRT station for everyone, not just the person who lives closest.</p>
          </div>
          <div className="hero-stat">
            <span className="stat-icon">
              <Compass size={18} />
            </span>
            <div>
              <strong>{state.network?.stations.length ?? '—'} stations</strong>
              <small>
                {state.network
                  ? new Set(state.network.nodes.map((node) => node.line_id)).size
                  : '—'}{' '}
                MRT lines · Singapore
              </small>
            </div>
          </div>
        </section>
        {state.networkStatus === 'error' && (
          <div className="network-alert" role="alert">
            <CircleAlert size={20} />
            <span>Couldn't load the MRT network. Make sure the backend is running.</span>
            <button className="secondary-button" onClick={state.retryNetwork}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        )}
        <div className="workspace">
          <aside>
            <Planner state={state} />
          </aside>
          <div className="workspace-main">
            {state.network ? (
              <NetworkMap
                network={state.network}
                participants={state.participants}
                recommendation={selected}
              />
            ) : (
              <div className="panel map-placeholder" role="status">
                <span className="empty-icon">
                  <MapPin size={28} />
                </span>
                <h2>
                  {state.networkStatus === 'loading'
                    ? 'Loading MRT network…'
                    : 'MRT network unavailable'}
                </h2>
                <p>Station data and the map will appear here.</p>
              </div>
            )}
            <Results
              network={state.network}
              participants={state.participants}
              results={state.results}
              status={state.status}
              selectedIndex={state.selectedIndex}
              onSelect={state.selectResult}
              onRetry={() => void state.submit()}
            />
            <div className="estimate-note">
              <Info size={18} />
              <div>
                <strong>Travel estimates, not live timings.</strong>
                <p>
                  {state.network?.estimate.disclaimer ??
                    'Excludes waiting times, disruptions and door-to-door travel.'}{' '}
                  {state.network &&
                    `Transfers estimated at ${state.network.estimate.transfer_minutes} minutes.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <footer className="site-footer">
        <span>MeetWhere · Singapore</span>
        <span>
          MRT data {state.network && `· snapshot ${state.network.estimate.snapshot_date} · `}
          <a
            href="https://github.com/elliotwutingfeng/singapore_train_station_coordinates"
            target="_blank"
            rel="noreferrer"
          >
            station coordinates
          </a>{' '}
          ·{' '}
          <a href="https://data.gov.sg/open-data-licence" target="_blank" rel="noreferrer">
            Open Data Licence
          </a>{' '}
          · contains URA and LTA data
        </span>
      </footer>
    </div>
  )
}

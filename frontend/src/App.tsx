import { CircleAlert, Map as MapIcon, RefreshCw } from 'lucide-react'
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
            <span className="brand-mark" aria-hidden="true">
              <MapIcon size={24} />
              <span className="brand-question">?</span>
            </span>
            <span>MeetWhere</span>
          </a>
          <span className="header-label">Singapore MRT trip planner</span>
        </div>
      </header>
      <main>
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
          <section className="workspace-planner">
            <h1>Find a meeting station</h1>
            <Planner state={state} />
          </section>
          <section id="route-map" className="workspace-map" aria-label="Route map">
            {state.network ? (
              <NetworkMap
                network={state.network}
                participants={state.participants}
                recommendation={selected}
              />
            ) : (
              <div className="panel map-placeholder" role="status">
                <h2>
                  {state.networkStatus === 'loading'
                    ? 'Loading MRT network…'
                    : 'MRT network unavailable'}
                </h2>
                <p>Station data and the map will appear here.</p>
              </div>
            )}
            <p className="estimate-note">
              {state.network?.estimate.disclaimer ??
                'Travel times exclude waiting, disruptions and walking.'}{' '}
              {state.network &&
                `Allow ${state.network.estimate.transfer_minutes} minutes per transfer.`}
            </p>
          </section>
          <div className="workspace-results">
            <Results
              network={state.network}
              participants={state.participants}
              results={state.results}
              status={state.status}
              selectedIndex={state.selectedIndex}
              onSelect={state.selectResult}
              onRetry={() => void state.submit()}
            />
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

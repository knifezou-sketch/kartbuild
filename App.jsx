import React, { useState } from 'react'
import LandingPage from './LandingPage'
import ConfiguratorPage from './ConfiguratorPage'
import MotorComparisonPage from './MotorComparisonPage'
import ContactPage from './ContactPage'

export default function App() {
  const [view, setView] = useState('landing') // 'landing' | 'motors' | 'configurator' | 'contact'

  const [config, setConfig] = useState({
    motor: '2T_standard',
    wheel: 'Wheel_standard',
    wheelColor: '#8a8a8a',
    exhaust: 'exhaust_standard',
    tank: 'Fuel_tank',
    brake: 'default',
    axle: 'default',
    seat: 'default',
    steer: 'default',
    frame: 'Frame',
    Mat_Frame_Paintable: '#6e7378',
    sprocketCover: 'Sprocket_cover',
    color: '#ffffffea'
  })

  return (
    /* OPRAVA: Zmenené na minHeight a odstránený overflow: hidden */
    <div style={{ width: '100vw', minHeight: '100vh', background: '#0f0f11', color: '#fff', fontFamily: 'sans-serif' }}>
      {view === 'landing' && (
        <LandingPage
          onStart={() => setView('configurator')}
          onOpenMotors={() => setView('motors')}
          onOpenContact={() => setView('contact')}
        />
      )}

      {view === 'motors' && (
        <MotorComparisonPage
          onBack={() => setView('landing')}
          onSelectMotor={(motorId) => {
            setConfig(prev => ({ ...prev, motor: motorId }))
            setView('configurator')
          }}
        />
      )}

      {view === 'configurator' && (
        <ConfiguratorPage
          config={config}
          setConfig={setConfig}
          onBack={() => setView('landing')}
        />
      )}

      {view === 'contact' && (
        <ContactPage
          onBack={() => setView('landing')}
          onStart={() => setView('configurator')}
          email="autor@example.com"
        />
      )}
    </div>
  )
}
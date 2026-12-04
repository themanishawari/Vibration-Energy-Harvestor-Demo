import { useCallback, useState } from 'react';
import Header from './components/Header';
import DrivePanel from './components/DrivePanel';
import EnergyPanel from './components/EnergyPanel';
import CircuitPanel from './components/CircuitPanel';
import BomPanel from './components/BomPanel';
import RequirementsPanel from './components/RequirementsPanel';
import TestPathPanel from './components/TestPathPanel';
import { useSimulation } from './hooks/useSimulation';

export default function App() {
  const [activeTab, setActiveTab] = useState('drive');
  const { simRef, controls, telemetry, actions } = useSimulation();

  const handleSelectTab = useCallback((tab) => {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <Header activeTab={activeTab} onSelectTab={handleSelectTab} />
      <main>
        <DrivePanel
          isActive={activeTab === 'drive'}
          simRef={simRef}
          controls={controls}
          telemetry={telemetry}
          actions={actions}
        />
        <EnergyPanel isActive={activeTab === 'energy'} telemetry={telemetry} />
        <CircuitPanel isActive={activeTab === 'build'} />
        <BomPanel isActive={activeTab === 'build'} />
        <RequirementsPanel isActive={activeTab === 'proof'} />
        <TestPathPanel isActive={activeTab === 'proof'} />
      </main>
    </>
  );
}

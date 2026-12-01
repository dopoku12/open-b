import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'; 
import Home from './pages/Home';  
import CrimeStats from './pages/CrimeStats' 
import NotFound from './pages/NotFound'
import CallStats from './pages/CallStats';

import { apiUrl, useGet } from './hooks/useGet';
import type { CallSummary } from './Types/Gettypes';

const EMPTY_CALL_SUMMARY: CallSummary = {
  totalCall: 0,
  len: [],
  graphData: [],
};

const App = () => {
  const { data: callSummary, isLoading, error, reload } = useGet(
    apiUrl('calls/summary'),
    EMPTY_CALL_SUMMARY,
  );

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={<Home isLoading={isLoading} error={error} reload={reload} />}
        >
          <Route index element={<CallStats data={callSummary} />} />
          <Route path="CrimeStats" element={<CrimeStats />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
};

export default App;
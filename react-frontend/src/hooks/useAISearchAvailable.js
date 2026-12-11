import { useEffect, useState } from 'react';
import { fetchAIAvailability } from '../api/aiSearch';

// Returns true only once the backend confirms AI search is switched on.
// Starts as false so AI features never flash on screen and then disappear.
export default function useAISearchAvailable() {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAIAvailability().then((ok) => { if (active) setAvailable(ok); });
    return () => { active = false; };
  }, []);

  return available;
}

import { useState } from 'react';
import { transactionAPI } from '../services/api';

/** Answers a purchase request and then calls onDone. Gives the state for the buttons and an error to show. */
export const useAnswer = (onDone) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const answer = async (request, action) => {
    setBusy(true);
    setError('');
    try {
      await transactionAPI.respond(request._id, action);
    } catch (err) {
      setError(err.message);
    }
    await onDone();
    setBusy(false);
  };
  return { answer, busy, error };
};

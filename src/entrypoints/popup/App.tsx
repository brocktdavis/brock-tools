import './App.css';
import { useStoredItem } from '@/hooks/useStoredItem';
import { cachedDecks, cachedNoteTypes } from '@/lib/storage/ankiCache';
import { preferences as preferenceStore } from '@/lib/storage/preferences';

function App() {
  const decks = useStoredItem(cachedDecks);
  const noteTypes = useStoredItem(cachedNoteTypes);
  const preferences = useStoredItem(preferenceStore);

  return (
    <>
      <h1>Brock Tools</h1>
      <div className="card">
        <p>
          Welcome to Brock Tools
        </p>
        <p>Prefs:</p>
        <ul>
          <li>Default Deck id: {preferences?.defaultDeckId}</li>
          <li>Default Note Type id: {preferences?.defaultNoteTypeId}</li>
        </ul>
        <p>Decks:</p>
        <ul>
          {decks?.map((deck) => (
            <li key={deck.id}>{deck.name}</li>
          ))}
        </ul>
        <p>Note Types:</p>
        <ul>
          {noteTypes?.map((noteType) => (
            <li key={noteType.id}>{noteType.name}</li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default App;

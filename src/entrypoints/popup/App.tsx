import './App.css';
import { useStoredItem } from '@/hooks/useStoredItem';
import { cachedDecks, cachedNoteTypes } from '@/lib/store/preferences';

function App() {
  const decks = useStoredItem(cachedDecks);
  const noteTypes = useStoredItem(cachedNoteTypes);

  return (
    <>
      <h1>Brock Tools</h1>
      <div className="card">
        <p>
          Welcome to Brock Tools
        </p>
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

import type { Song } from '@/types';

interface SearchFilters {
  query: string;
  searchFields: ('title' | 'artist' | 'album')[];
  dateAdded?: 'today' | 'thisWeek' | 'thisMonth' | 'thisYear';
  duration?: 'short' | 'medium' | 'long'; // < 3 min, 3-5 min, > 5 min
  sortBy: 'title' | 'artist' | 'album' | 'dateAdded';
  sortOrder: 'asc' | 'desc';
}

class SearchService {
  private fuseOptions = {
    keys: ['title', 'artist', 'album'],
    threshold: 0.4,
    includeScore: true,
    ignoreLocation: true
  };

  // Fuzzy search implementation
  fuzzySearch(query: string, songs: Song[]): Song[] {
    if (!query.trim()) return songs;

    const normalizedQuery = query.toLowerCase().trim();
    
    return songs.filter(song => {
      const title = song.title.toLowerCase();
      const artist = song.artist.toLowerCase();
      const album = song.album.toLowerCase();

      // Simple fuzzy matching
      return this.fuzzyMatch(normalizedQuery, title) ||
             this.fuzzyMatch(normalizedQuery, artist) ||
             this.fuzzyMatch(normalizedQuery, album);
    });
  }

  private fuzzyMatch(pattern: string, text: string): boolean {
    if (pattern.length === 0) return true;
    if (text.length === 0) return false;

    // Exact match
    if (text.includes(pattern)) return true;

    // Allow for some typos (simple Levenshtein-like check)
    if (Math.abs(pattern.length - text.length) > pattern.length * 0.4) {
      return false;
    }

    // Check for character-by-character matching with tolerance
    let patternIndex = 0;
    let textIndex = 0;
    let errors = 0;
    const maxErrors = Math.floor(pattern.length * 0.3); // 30% tolerance

    while (patternIndex < pattern.length && textIndex < text.length) {
      if (pattern[patternIndex] === text[textIndex]) {
        patternIndex++;
        textIndex++;
      } else {
        errors++;
        if (errors > maxErrors) return false;
        textIndex++;
      }
    }

    return patternIndex >= pattern.length - Math.floor(pattern.length * 0.2);
  }

  // Multi-field search
  search(query: string, songs: Song[], fields: ('title' | 'artist' | 'album')[]): Song[] {
    if (!query.trim()) return songs;

    const normalizedQuery = query.toLowerCase().trim();

    return songs.filter(song => {
      return fields.some(field => {
        const value = song[field].toLowerCase();
        return value.includes(normalizedQuery);
      });
    });
  }

  // Apply advanced filters
  filterSongs(songs: Song[], filters: Partial<SearchFilters>): Song[] {
    let result = [...songs];

    // Date added filter
    if (filters.dateAdded) {
      const now = Date.now();
      const dayInMs = 24 * 60 * 60 * 1000;
      
      result = result.filter(song => {
        const diff = now - song.createdAt;
        switch (filters.dateAdded) {
          case 'today':
            return diff < dayInMs;
          case 'thisWeek':
            return diff < dayInMs * 7;
          case 'thisMonth':
            return diff < dayInMs * 30;
          case 'thisYear':
            return diff < dayInMs * 365;
          default:
            return true;
        }
      });
    }

    // Duration filter
    if (filters.duration) {
      result = result.filter(song => {
        switch (filters.duration) {
          case 'short':
            return song.duration < 180; // < 3 min
          case 'medium':
            return song.duration >= 180 && song.duration <= 300; // 3-5 min
          case 'long':
            return song.duration > 300; // > 5 min
          default:
            return true;
        }
      });
    }

    return result;
  }

  // Sort songs
  sortSongs(songs: Song[], sortBy: string, sortOrder: 'asc' | 'desc' = 'asc'): Song[] {
    const sorted = [...songs].sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'artist':
          comparison = a.artist.localeCompare(b.artist);
          break;
        case 'album':
          comparison = a.album.localeCompare(b.album);
          break;
        case 'dateAdded':
          comparison = a.createdAt - b.createdAt;
          break;
        default:
          comparison = 0;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }

  // Group songs by field
  groupSongs(songs: Song[], field: 'artist' | 'album' | 'folder'): Map<string, Song[]> {
    const groups = new Map<string, Song[]>();

    songs.forEach(song => {
      let key: string;
      
      switch (field) {
        case 'artist':
          key = song.artist || 'Unknown Artist';
          break;
        case 'album':
          key = song.album || 'Unknown Album';
          break;
        case 'folder':
          // Extract folder from path
          const pathParts = song.path.split('/');
          key = pathParts[pathParts.length - 2] || 'Root';
          break;
        default:
          key = 'Unknown';
      }

      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(song);
    });

    // Sort groups alphabetically
    return new Map([...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])));
  }

  // Get folder structure
  getFolderStructure(songs: Song[]): FolderNode {
    const root: FolderNode = { name: 'Root', path: '', children: [], songs: [] };

    songs.forEach(song => {
      const pathParts = song.path.split('/');
      let current = root;

      for (let i = 0; i < pathParts.length - 1; i++) {
        const part = pathParts[i];
        let child = current.children.find(c => c.name === part);

        if (!child) {
          child = { 
            name: part, 
            path: pathParts.slice(0, i + 1).join('/'),
            children: [],
            songs: []
          };
          current.children.push(child);
        }

        current = child;
      }

      current.songs.push(song);
    });

    return root;
  }
}

interface FolderNode {
  name: string;
  path: string;
  children: FolderNode[];
  songs: Song[];
}

export const searchService = new SearchService();
export type { SearchFilters, FolderNode };

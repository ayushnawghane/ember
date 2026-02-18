import React, { useState, useMemo } from 'react';
import { IonIcon, IonButton, IonBadge } from '@ionic/react';
import { 
  search, 
  funnel,
  close,
  arrowUp,
  arrowDown
} from 'ionicons/icons';
import type { Song } from '@/types';
import { searchService, type SearchFilters } from '@/services/searchService';
import './AdvancedSearch.css';

interface AdvancedSearchProps {
  songs: Song[];
  onFilterChange: (filteredSongs: Song[]) => void;
}

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({ songs, onFilterChange }) => {
  const [query, setQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    searchFields: ['title', 'artist', 'album'],
    sortBy: 'title',
    sortOrder: 'asc'
  });

  // Apply search and filters
  const filteredSongs = useMemo(() => {
    let result = songs;

    // Apply fuzzy search
    if (query.trim()) {
      result = searchService.fuzzySearch(query, result);
    }

    // Apply additional filters
    result = searchService.filterSongs(result, filters);

    // Apply sorting
    result = searchService.sortSongs(result, filters.sortBy, filters.sortOrder);

    return result;
  }, [songs, query, filters]);

  // Notify parent of filter changes
  React.useEffect(() => {
    onFilterChange(filteredSongs);
  }, [filteredSongs, onFilterChange]);

  const toggleSort = (field: SearchFilters['sortBy']) => {
    setFilters(prev => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc'
    }));
  };

  const activeFiltersCount = [
    filters.dateAdded,
    filters.duration,
    query.trim()
  ].filter(Boolean).length;

  return (
    <div className="advanced-search">
      {/* Search Input */}
      <div className="search-input-container">
        <IonIcon icon={search} className="search-icon" />
        <input
          type="text"
          placeholder="Search songs, artists, albums..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="search-input"
        />
        {query && (
          <IonButton
            fill="clear"
            size="small"
            onClick={() => setQuery('')}
            className="clear-search-btn"
          >
            <IonIcon icon={close} />
          </IonButton>
        )}
        <IonButton
          fill="clear"
          size="small"
          onClick={() => setShowFilters(!showFilters)}
          className="filter-toggle-btn"
        >
          <IonIcon icon={funnel} />
          {activeFiltersCount > 0 && (
            <IonBadge color="primary" className="filter-badge">
              {activeFiltersCount}
            </IonBadge>
          )}
        </IonButton>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="filter-panel">
          {/* Sort Options */}
          <div className="filter-section">
            <label className="filter-label">Sort By</label>
            <div className="sort-buttons">
              {(['title', 'artist', 'album'] as const).map((field) => (
                <button
                  key={field}
                  className={`sort-btn ${filters.sortBy === field ? 'active' : ''}`}
                  onClick={() => toggleSort(field)}
                >
                  {field.charAt(0).toUpperCase() + field.slice(1)}
                  {filters.sortBy === field && (
                    <IonIcon 
                      icon={filters.sortOrder === 'asc' ? arrowUp : arrowDown}
                      className="sort-icon"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Date Added Filter */}
          <div className="filter-section">
            <label className="filter-label">Date Added</label>
            <div className="filter-options">
              {[
                { value: undefined, label: 'All Time' },
                { value: 'today', label: 'Today' },
                { value: 'thisWeek', label: 'This Week' },
                { value: 'thisMonth', label: 'This Month' },
                { value: 'thisYear', label: 'This Year' }
              ].map((option) => (
                <button
                  key={option.label}
                  className={`filter-option ${filters.dateAdded === option.value ? 'active' : ''}`}
                  onClick={() => setFilters(prev => ({
                    ...prev,
                    dateAdded: option.value as SearchFilters['dateAdded']
                  }))}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Filter */}
          <div className="filter-section">
            <label className="filter-label">Duration</label>
            <div className="filter-options">
              {[
                { value: undefined, label: 'All' },
                { value: 'short', label: '< 3 min' },
                { value: 'medium', label: '3-5 min' },
                { value: 'long', label: '> 5 min' }
              ].map((option) => (
                <button
                  key={option.label}
                  className={`filter-option ${filters.duration === option.value ? 'active' : ''}`}
                  onClick={() => setFilters(prev => ({
                    ...prev,
                    duration: option.value as SearchFilters['duration']
                  }))}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Clear Filters */}
          <IonButton
            expand="block"
            fill="clear"
            onClick={() => {
              setQuery('');
              setFilters({
                query: '',
                searchFields: ['title', 'artist', 'album'],
                sortBy: 'title',
                sortOrder: 'asc'
              });
            }}
            className="clear-filters-btn"
          >
            Clear All Filters
          </IonButton>
        </div>
      )}

      {/* Results Count */}
      <div className="results-count">
        {filteredSongs.length} {filteredSongs.length === 1 ? 'song' : 'songs'}
        {filteredSongs.length !== songs.length && ` of ${songs.length}`}
      </div>
    </div>
  );
};

import { forwardRef } from 'react';
import { Input } from './Input';
import { useFetch } from '../../hooks/useFetch';
import { lookupService } from '../../services/lookupService';

/**
 * City text input with API-backed autocomplete suggestions.
 * TODO [SPRING BOOT]: Provide city suggestions for the search/publish forms | GET /api/rides/cities | request: none | response: List<String>
 * Falls back to a plain free-text input when the endpoint returns no cities.
 */
export const CityInput = forwardRef(function CityInput(props, ref) {
  const { data: cities } = useFetch(() => lookupService.getCities(), []);
  const options = Array.isArray(cities) ? cities : [];

  return <Input ref={ref} datalist={options} autoComplete="off" {...props} />;
});

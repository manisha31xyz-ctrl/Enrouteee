package com.enroute.integration.maps;

/**
 * A route estimate produced by an external routing provider.
 *
 * @param miles  distance in miles
 * @param minutes estimated travel time in minutes
 * @param source identifier of the provider that produced the estimate
 */
public record RouteEstimate(double miles, double minutes, String source) {
}

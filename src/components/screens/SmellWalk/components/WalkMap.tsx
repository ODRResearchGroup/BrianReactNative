import React from 'react';
import type { IndoorAtlasFloorPlan } from '../../../../services/indoor/indoorAtlas';
import type { LiveLocation } from '../../../../services/walk/WalkRecordingService';
import LiveLocationMap from '../../../common/LiveLocationMap';

type Props = {
  location: LiveLocation | null;
  trail: LiveLocation[];
  floorPlan?: IndoorAtlasFloorPlan | null;
};

export default function WalkMap({ location, trail, floorPlan }: Props) {
  return (
    <LiveLocationMap
      coordinates={location}
      trail={trail}
      floorPlan={floorPlan}
    />
  );
}

package com.blegpsapp.indooratlas

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.indooratlas.android.sdk.IALocation
import com.indooratlas.android.sdk.IALocationListener
import com.indooratlas.android.sdk.IALocationManager
import com.indooratlas.android.sdk.IALocationRequest
import com.indooratlas.android.sdk.IARegion
import com.indooratlas.android.sdk.resources.IALatLng

// Runs the IndoorAtlas positioning SDK and sends to JavaScript:
//  - "IndoorAtlasLocation": each position, with latitude, longitude and floorLevel.
//  - "IndoorAtlasFloorPlan": the floor plan the user is on, or null when they leave it.
// The SDK must be created and called on Android's main thread, so every call is posted there.
class IndoorAtlasModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val TAG = "IndoorAtlas"
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private var manager: IALocationManager? = null

    private val listener = object : IALocationListener {
        override fun onLocationChanged(location: IALocation) {
            Log.i(TAG, "Position lat=${location.latitude} lon=${location.longitude} floor=${location.floorLevel}")
            val event = Arguments.createMap().apply {
                putDouble("latitude", location.latitude)
                putDouble("longitude", location.longitude)
                putInt("floorLevel", location.floorLevel)
            }
            emit("IndoorAtlasLocation", event)
        }

        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {
            Log.i(TAG, "Status: provider=$provider status=$status")
        }
    }

    // Floor plans arrive as regions. Each floor plan carries its image URL and the
    // latitude/longitude of its four corners, which is exactly how IndoorAtlas places it.
    private val regionListener = object : IARegion.Listener {
        override fun onEnterRegion(region: IARegion) {
            if (region.type != IARegion.TYPE_FLOOR_PLAN) {
                return
            }
            val plan = region.floorPlan
            if (plan == null) {
                Log.w(TAG, "Floor plan region without a floor plan")
                return
            }
            Log.i(TAG, "Floor plan entered: ${plan.name} floor=${plan.floorLevel}")
            val corners: WritableArray = Arguments.createArray()
            // Order matches the map image layer: top-left, top-right, bottom-right, bottom-left.
            for (corner in listOf(plan.topLeft, plan.topRight, plan.bottomRight, plan.bottomLeft)) {
                corners.pushArray(lngLat(corner))
            }
            val event = Arguments.createMap().apply {
                putString("id", plan.id)
                putString("name", plan.name)
                putInt("floorLevel", plan.floorLevel)
                putString("url", plan.url)
                putArray("corners", corners)
            }
            emit("IndoorAtlasFloorPlan", event)
        }

        override fun onExitRegion(region: IARegion) {
            if (region.type != IARegion.TYPE_FLOOR_PLAN) {
                return
            }
            Log.i(TAG, "Floor plan left")
            emit("IndoorAtlasFloorPlan", null)
        }
    }

    override fun getName(): String = "IndoorAtlas"

    @ReactMethod
    fun start(promise: Promise) {
        mainHandler.post {
            try {
                val locationManager =
                    manager ?: IALocationManager.create(reactContext).also { manager = it }
                locationManager.requestLocationUpdates(IALocationRequest.create(), listener)
                locationManager.registerRegionListener(regionListener)
                Log.i(TAG, "Location updates requested")
                promise.resolve(true)
            } catch (error: Exception) {
                Log.e(TAG, "Start failed", error)
                promise.reject("INDOOR_ATLAS_START", error)
            }
        }
    }

    @ReactMethod
    fun stop() {
        mainHandler.post {
            Log.i(TAG, "Stop requested")
            manager?.removeLocationUpdates(listener)
            manager?.unregisterRegionListener(regionListener)
            emit("IndoorAtlasFloorPlan", null)
        }
    }

    // Needed by NativeEventEmitter.
    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}

    private fun emit(eventName: String, payload: Any?) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, payload)
    }

    private fun lngLat(point: IALatLng): WritableArray {
        val pair = Arguments.createArray()
        pair.pushDouble(point.longitude)
        pair.pushDouble(point.latitude)
        return pair
    }
}

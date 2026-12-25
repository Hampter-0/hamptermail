package nl.hampternom.hamptermail;

import org.json.JSONException;
import org.json.JSONObject;

/** The Firebase project of your server. The server tells which one, so everyone can use their own. */
record PushApp(String projectId, String appId, String apiKey, String senderId) {
    static PushApp parse(String json) {
        if (json == null) {
            return null;
        }
        try {
            return from(new JSONObject(json));
        } catch (JSONException error) {
            return null;
        }
    }

    static PushApp from(JSONObject app) throws JSONException {
        return new PushApp(
            app.getString("projectId"),
            app.getString("appId"),
            app.getString("apiKey"),
            app.getString("senderId")
        );
    }

    String toJson() throws JSONException {
        return new JSONObject()
            .put("projectId", projectId)
            .put("appId", appId)
            .put("apiKey", apiKey)
            .put("senderId", senderId)
            .toString();
    }
}

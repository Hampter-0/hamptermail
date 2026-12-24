package nl.hampternom.hamptermail;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

record Mail(long uid, String date, boolean seen, String sender, String subject) {
    static Mail from(JSONObject message) throws JSONException {
        return new Mail(
            message.getLong("uid"),
            message.getString("date"),
            message.getBoolean("seen"),
            senderOf(message.getJSONArray("from")),
            subjectOf(message.getString("subject"))
        );
    }

    private static String senderOf(JSONArray from) {
        JSONObject first = from.optJSONObject(0);
        if (first == null) {
            return "Unknown sender";
        }
        String name = first.optString("name");
        if (name.isBlank()) {
            return first.optString("address");
        }
        return name;
    }

    private static String subjectOf(String subject) {
        if (subject.isBlank()) {
            return "(no subject)";
        }
        return subject;
    }
}

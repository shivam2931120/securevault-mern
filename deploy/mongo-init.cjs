/* global db */
db.getSiblingDB('securevault').createUser({user:'vault',pwd:process.env.MONGO_APP_PASSWORD,roles:[{role:'readWrite',db:'securevault'}]});

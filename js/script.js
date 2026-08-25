/* =========================================================
   ZIMBABWE ENVIRONMENTAL & SPATIAL MONITORING DASHBOARD
   Main JavaScript File

   Geo Application Development Project
   ========================================================= */


/* =========================================================
   1. INITIALISE LEAFLET MAP
   ========================================================= */

// Create the map and centre it on Zimbabwe.
const map = L.map("map").setView(
    [-19.0, 29.8],
    6
);


/* =========================================================
   2. MAP PANES
   ========================================================= */

/*
   Leaflet uses panes to control which map layers appear
   above or below other layers.

   The land-cover points are placed above the province
   boundaries so they remain clickable.
*/

map.createPane("provincePane");

map.getPane("provincePane").style.zIndex = 400;


map.createPane("markerPane");

map.getPane("markerPane").style.zIndex = 650;


/* =========================================================
   3. BASEMAPS
   ========================================================= */

// OpenStreetMap.
const openStreetMap = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',

        maxZoom: 19
    }
);


// OpenTopoMap.
const openTopoMap = L.tileLayer(
    "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    {
        attribution:
            'Map data &copy; OpenStreetMap contributors, SRTM | Map style &copy; OpenTopoMap',

        maxZoom: 17
    }
);


// Add OpenStreetMap by default.
openStreetMap.addTo(map);


/* =========================================================
   4. LAND-COVER LAYER
   ========================================================= */

/*
   This layer contains the real land-cover observations
   from:

       data/landcover_points.geojson
*/

const landCoverLayer =
    L.layerGroup();


/* =========================================================
   5. LAYER CONTROL
   ========================================================= */

const baseMaps = {

    "OpenStreetMap":
        openStreetMap,

    "OpenTopoMap":
        openTopoMap

};


const overlayMaps = {

    "Land Cover Observations":
        landCoverLayer

};


L.control.layers(
    baseMaps,
    overlayMaps,
    {
        collapsed: false
    }
).addTo(map);


/* =========================================================
   6. PROVINCE VARIABLES
   ========================================================= */

// Store province layers.
const provinceLayers = {};


// Store complete province GeoJSON layer.
let provinceGeoJSON;


/* =========================================================
   7. PROVINCE STYLE
   ========================================================= */

function provinceStyle() {

    return {

        color: "#315d4f",

        weight: 1.5,

        fillColor: "#72ae92",

        fillOpacity: 0.30,

        pane: "provincePane"

    };

}


/* =========================================================
   8. PROVINCE HIGHLIGHT
   ========================================================= */

function highlightProvince(event) {

    const layer =
        event.target;


    layer.setStyle({

        weight: 3,

        color: "#173c34",

        fillColor: "#4c9a7b",

        fillOpacity: 0.50

    });


    layer.bringToFront();

}


/* =========================================================
   9. RESET PROVINCE STYLE
   ========================================================= */

function resetProvinceStyle(event) {

    if (provinceGeoJSON) {

        provinceGeoJSON.resetStyle(
            event.target
        );

    }

}


/* =========================================================
   10. GET PROVINCE NAME
   ========================================================= */

/*
   Your GeoJSON uses:

       ADM1_EN

   This function also supports a few alternative field
   names in case the data changes later.
*/

function getProvinceName(properties) {

    if (!properties) {

        return "Unknown Province";

    }


    return (

        properties.ADM1_EN ||

        properties.NAME_1 ||

        properties.name ||

        properties.NAME ||

        properties.province ||

        properties.PROVINCE ||

        "Unknown Province"

    );

}


/* =========================================================
   11. PROVINCE CLICK
   ========================================================= */

function selectProvince(event) {

    const layer =
        event.target;


    const properties =
        layer.feature &&
        layer.feature.properties
            ? layer.feature.properties
            : {};


    const provinceName =
        getProvinceName(properties);


    /*
       Zoom to the selected province.
    */

    const bounds =
        layer.getBounds();


    if (bounds.isValid()) {

        map.fitBounds(
            bounds,
            {
                padding: [30, 30],

                maxZoom: 9,

                animate: true,

                duration: 0.8
            }
        );

    }


    /*
       Open the province popup.
    */

    layer.bindPopup(

        `
        <div class="province-popup">

            <strong>
                ${provinceName}
            </strong>

            <br>

            Zimbabwe Province

        </div>
        `

    );


    layer.openPopup();

}


/* =========================================================
   12. PROVINCE FEATURE INTERACTION
   ========================================================= */

function onEachProvince(
    feature,
    layer
) {

    const properties =
        feature.properties || {};


    const provinceName =
        getProvinceName(properties);


    /*
       Store the layer using the province name.
    */

    provinceLayers[
        provinceName.trim().toLowerCase()
    ] = layer;


    /*
       Add interactions.
    */

    layer.on({

        mouseover:
            highlightProvince,

        mouseout:
            resetProvinceStyle,

        click:
            selectProvince

    });


    /*
       Add popup.
    */

    layer.bindPopup(

        `
        <strong>
            ${provinceName}
        </strong>

        <br>

        Zimbabwe Province
        `

    );

}


/* =========================================================
   13. LOAD PROVINCE GEOJSON
   ========================================================= */

fetch(
    "data/provinces.geojson"
)

    .then(function(response) {

        if (!response.ok) {

            throw new Error(

                `Province GeoJSON could not be loaded. HTTP status: ${response.status}`

            );

        }


        return response.json();

    })

    .then(function(data) {

        /*
           Validate GeoJSON.
        */

        if (

            !data ||

            data.type !==
                "FeatureCollection" ||

            !Array.isArray(
                data.features
            )

        ) {

            throw new Error(
                "The province GeoJSON is not a valid FeatureCollection."
            );

        }


        /*
           Create province layer.
        */

        provinceGeoJSON =
            L.geoJSON(
                data,
                {

                    style:
                        provinceStyle,

                    onEachFeature:
                        onEachProvince

                }
            );


        /*
           Add provinces to map.
        */

        provinceGeoJSON.addTo(
            map
        );


        console.log(
            "Zimbabwe province boundaries loaded successfully."
        );


        console.log(
            "Provinces loaded:",
            data.features.length
        );

    })

    .catch(function(error) {

        console.error(
            "Unable to load Zimbabwe province GeoJSON:",
            error
        );


        console.info(
            "Check that data/provinces.geojson exists and that the application is being run through a local web server."
        );

    });


/* =========================================================
   14. PROVINCE SEARCH
   ========================================================= */

const provinceSearch =
    document.getElementById(
        "provinceSearch"
    );


if (provinceSearch) {

    provinceSearch.addEventListener(
        "change",
        function() {

            const selectedProvince =
                provinceSearch.value.trim();


            /*
               Ignore empty/default option.
            */

            if (!selectedProvince) {

                return;

            }


            /*
               Convert selected province name
               to lowercase for comparison.
            */

            const searchName =
                selectedProvince
                    .toLowerCase();


            /*
               First try the stored province layers.
            */

            let selectedLayer =
                provinceLayers[
                    searchName
                ] || null;


            /*
               If necessary, search through all
               actual GeoJSON layers.
            */

            if (!selectedLayer) {

                Object.values(
                    provinceLayers
                ).forEach(
                    function(layer) {

                        if (
                            selectedLayer
                        ) {

                            return;

                        }


                        const properties =
                            layer.feature &&
                            layer.feature.properties
                                ? layer.feature.properties
                                : {};


                        const provinceName =
                            getProvinceName(
                                properties
                            );


                        if (

                            provinceName
                                .trim()
                                .toLowerCase()
                            === searchName

                        ) {

                            selectedLayer =
                                layer;

                        }

                    }
                );

            }


            /*
               Zoom to the province.
            */

            if (selectedLayer) {

                const bounds =
                    selectedLayer.getBounds();


                if (
                    bounds.isValid()
                ) {

                    map.fitBounds(

                        bounds,

                        {

                            padding:
                                [30, 30],

                            maxZoom:
                                9,

                            animate:
                                true,

                            duration:
                                0.8

                        }

                    );

                }


                /*
                   Open popup.
                */

                selectedLayer.openPopup();


                console.log(
                    `Zoomed to province: ${selectedProvince}`
                );

            }

            else {

                console.warn(

                    `Province "${selectedProvince}" was not found in the loaded province GeoJSON.`

                );

            }

        }
    );

}


/* =========================================================
   15. LAND-COVER DATA VARIABLES
   ========================================================= */


/*
   Stores the number of observations in each
   land-cover class.
*/

const landCoverClassCounts = {};


/*
   Stores observations by province if a province
   attribute exists.
*/

const provinceObservationCounts = {};


/*
   Stores unique land-cover classes.
*/

const landCoverClasses =
    new Set();


/*
   Stores colours assigned to each class.
*/

const landCoverClassColors = {};


/* =========================================================
   16. MEANINGFUL LAND-COVER COLOURS
   ========================================================= */

const predefinedLandCoverColors = {

    "Water": "#1976D2",

    "Forest": "#1B5E20",

    "Woodland": "#388E3C",

    "Grassland": "#7CB342",

    "Shrubland": "#689F38",

    "Built-up": "#757575",

    "Bareland": "#8D6E63",

    "Maize": "#F9A825",

    "Sorghum": "#E65100",

    "Wheat": "#D4AC0D",

    "Rice": "#66BB6A",

    "Sunflower": "#FFD600",

    "Soy bean": "#8E44AD",

    "Sesame": "#C49A6C",

    "Rape Seed": "#F4D03F",

    "Beans": "#6A1B9A",

    "Sugarbean": "#7B1FA2",

    "Cow pea": "#8D6E63",

    "Groundnuts": "#C49A6C",

    "Roundnuts": "#A67C52",

    "Edible dry beans": "#8E44AD",

    "Cotton": "#FFFFFF",

    "Tobacco": "#795548",

    "Sugarcane": "#43A047",

    "Tomato": "#E53935",

    "Onions": "#9C27B0",

    "Cabbage": "#26A69A",

    "Irish Potato": "#BCAAA4",

    "Sweet potato": "#FF7043",

    "Banana": "#FDD835",

    "Pearl Millet": "#D7BDE2",

    "Finger Millet": "#B7950B"

};


/* =========================================================
   17. AUTOMATIC COLOUR GENERATION
   ========================================================= */

function generateClassColor(
    index,
    totalClasses,
    className
) {

    /*
       Use predefined colour when available.
    */

    if (
        predefinedLandCoverColors[
            className
        ]
    ) {

        return predefinedLandCoverColors[
            className
        ];

    }


    /*
       Generate colour automatically for
       classes not listed above.
    */

    const goldenAngle =
        137.508;


    const hue =
        Math.round(

            (index * goldenAngle) % 360

        );


    return `hsl(${hue}, 65%, 45%)`;

}


/* =========================================================
   18. CREATE LAND-COVER LEGEND
   ========================================================= */

/*
   Creates a real Leaflet legend using the exact same
   colours used by the map points.
*/

function createLandCoverLegend(
    classArray
) {

    /*
       Remove an existing legend if one exists.
    */

    const existingLegend =
        document.querySelector(
            ".landcover-legend"
        );


    if (existingLegend) {

        existingLegend.remove();

    }


    /*
       Create Leaflet control.
    */

    const legend =
        L.control({
            position: "bottomright"
        });


    legend.onAdd =
        function() {

            const div =
                L.DomUtil.create(
                    "div",
                    "landcover-legend"
                );


            /*
               Prevent map clicks and scrolling
               from interacting with the map.
            */

            L.DomEvent.disableClickPropagation(
                div
            );

            L.DomEvent.disableScrollPropagation(
                div
            );


            /*
               Legend title.
            */

            let html = `

                <div class="legend-title">

                    Land-Cover Observations

                </div>

                <div class="legend-subtitle">

                    2024 observation classes

                </div>

            `;


            /*
               Sort classes alphabetically.
            */

            const sortedClasses =
                [...classArray].sort();


            /*
               Create one coloured symbol for
               every class.
            */

            sortedClasses.forEach(
                function(className) {

                    const colour =
                        landCoverClassColors[
                            className
                        ];


                    const count =
                        landCoverClassCounts[
                            className
                        ] || 0;


                    html += `

                        <div class="legend-item">

                            <span
                                class="legend-colour"
                                style="
                                    background-color:
                                    ${colour};
                                "
                            ></span>

                            <span class="legend-label">

                                ${className}

                                (${count})

                            </span>

                        </div>

                    `;

                }
            );


            div.innerHTML =
                html;


            return div;

        };


    legend.addTo(
        map
    );

}


/* =========================================================
   19. LOAD LAND-COVER POINT DATA
   ========================================================= */

fetch(
    "data/landcover_points.geojson"
)

    .then(function(response) {

        if (!response.ok) {

            throw new Error(

                `Land-cover GeoJSON could not be loaded. HTTP status: ${response.status}`

            );

        }


        return response.json();

    })

    .then(function(data) {

        /*
           Validate GeoJSON.
        */

        if (

            !data ||

            data.type !==
                "FeatureCollection" ||

            !Array.isArray(
                data.features
            )

        ) {

            throw new Error(
                "The land-cover dataset is not a valid GeoJSON FeatureCollection."
            );

        }


        if (
            data.features.length === 0
        ) {

            throw new Error(
                "The land-cover GeoJSON contains no features."
            );

        }


        /* -------------------------------------------------
           FIRST PASS
           Detect all land-cover classes.
           ------------------------------------------------- */

        data.features.forEach(
            function(feature) {

                const properties =
                    feature.properties || {};


                const className =
                    properties.Class1 ||
                    "Unknown";


                landCoverClasses.add(
                    className
                );

            }
        );


        /*
           Convert Set to Array.
        */

        const classArray =
            Array.from(
                landCoverClasses
            );


        /* -------------------------------------------------
           Generate class colours.
           ------------------------------------------------- */

        classArray.forEach(
            function(
                className,
                index
            ) {

                landCoverClassColors[
                    className
                ] =
                    generateClassColor(
                        index,
                        classArray.length,
                        className
                    );

            }
        );


        /* -------------------------------------------------
           SECOND PASS
           Create map points.
           ------------------------------------------------- */

        data.features.forEach(
            function(feature) {

                /*
                   Validate Point geometry.
                */

                if (

                    !feature.geometry ||

                    feature.geometry.type !==
                        "Point" ||

                    !Array.isArray(
                        feature.geometry.coordinates
                    )

                ) {

                    console.warn(
                        "Skipping invalid point feature:",
                        feature
                    );

                    return;

                }


                const coordinates =
                    feature.geometry.coordinates;


                /*
                   GeoJSON coordinates are:

                       [longitude, latitude]
                */

                const longitude =
                    Number(
                        coordinates[0]
                    );


                const latitude =
                    Number(
                        coordinates[1]
                    );


                /*
                   Validate coordinates.
                */

                if (

                    !Number.isFinite(
                        longitude
                    ) ||

                    !Number.isFinite(
                        latitude
                    )

                ) {

                    console.warn(
                        "Skipping feature with invalid coordinates:",
                        feature
                    );

                    return;

                }


                const properties =
                    feature.properties || {};


                const fid =
                    properties.FID ??
                    "N/A";


                const className =
                    properties.Class1 ||
                    "Unknown";


                const classNumber =
                    properties.ClassNo1 ??
                    "N/A";


                const year =
                    properties.Year ??
                    "N/A";


                const season =
                    properties.Season ||
                    "N/A";


                /* -------------------------------------------------
                   Count observations by class.
                   ------------------------------------------------- */

                if (

                    landCoverClassCounts[
                        className
                    ] === undefined

                ) {

                    landCoverClassCounts[
                        className
                    ] = 0;

                }


                landCoverClassCounts[
                    className
                ]++;


                /* -------------------------------------------------
                   Check for province information.
                   ------------------------------------------------- */

                const provinceName =

                    properties.Province ||

                    properties.province ||

                    properties.PROVINCE ||

                    properties.ProvinceName ||

                    properties.province_name;


                if (provinceName) {

                    if (

                        provinceObservationCounts[
                            provinceName
                        ] === undefined

                    ) {

                        provinceObservationCounts[
                            provinceName
                        ] = 0;

                    }


                    provinceObservationCounts[
                        provinceName
                    ]++;

                }


                /* -------------------------------------------------
                   Create small point marker.
                   ------------------------------------------------- */

                const marker =
                    L.circleMarker(

                        [
                            latitude,
                            longitude
                        ],

                        {

                            radius: 4,

                            fillColor:
                                landCoverClassColors[
                                    className
                                ],

                            color:
                                "#ffffff",

                            weight: 0.5,

                            opacity: 1,

                            fillOpacity: 0.9,

                            pane:
                                "markerPane"

                        }

                    );


                /* -------------------------------------------------
                   Popup information.
                   ------------------------------------------------- */

                const popupContent = `

                    <div class="landcover-popup">

                        <h4>
                            Land Cover Observation
                        </h4>

                        <strong>
                            Feature ID:
                        </strong>

                        ${fid}

                        <br>

                        <strong>
                            Land Cover Class:
                        </strong>

                        ${className}

                        <br>

                        <strong>
                            Class Number:
                        </strong>

                        ${classNumber}

                        <br>

                        <strong>
                            Year:
                        </strong>

                        ${year}

                        <br>

                        <strong>
                            Season:
                        </strong>

                        ${season}

                        <br>

                        <strong>
                            Longitude:
                        </strong>

                        ${longitude.toFixed(6)}

                        <br>

                        <strong>
                            Latitude:
                        </strong>

                        ${latitude.toFixed(6)}

                    </div>

                `;


                marker.bindPopup(
                    popupContent
                );


                /*
                   Add marker to the land-cover layer.
                */

                marker.addTo(
                    landCoverLayer
                );

            }
        );


        /*
           Add observation points to the map.
        */

        landCoverLayer.addTo(
            map
        );


        /*
           Create legend after colours
           and counts are ready.
        */

        createLandCoverLegend(
            classArray
        );


        /* -------------------------------------------------
           Console information.
           ------------------------------------------------- */

        console.log(
            "Land-cover dataset loaded successfully."
        );


        console.log(
            `Total observations: ${data.features.length}`
        );


// Update the dashboard statistics card
// using the actual number of GeoJSON observations.
const observationCountElement =
    document.getElementById("observationCount");

if (observationCountElement) {

    observationCountElement.textContent =
        data.features.length.toLocaleString();

}
        console.log(
            "Land-cover classes:",
            classArray
        );


        console.log(
            "Observations by class:",
            landCoverClassCounts
        );


        /*
           Province handling.
        */

        if (

            Object.keys(
                provinceObservationCounts
            ).length > 0

        ) {

            console.log(
                "Observations by province:",
                provinceObservationCounts
            );

        }

        else {

            console.info(
                "No province attribute was found in the land-cover dataset. Province observation counts were not calculated."
            );

        }


        /*
           Create the real charts AFTER the data has
           finished loading.
        */

        createEnvironmentalChart();

        createLandUseChart();

    })

    .catch(function(error) {

        console.error(
            "Unable to load the land-cover point dataset:",
            error
        );


        console.info(
            "Check that data/landcover_points.geojson exists and that the application is being run through a local web server."
        );

    });


/* =========================================================
   20. ENVIRONMENTAL INDICATOR CHART
   ========================================================= */

/*
   This chart now uses the REAL land-cover observations.

   It is no longer demonstration data.
*/

function createEnvironmentalChart() {

    const chartElement =
        document.getElementById(
            "environmentChart"
        );


    if (!chartElement) {

        console.warn(
            "environmentChart canvas was not found."
        );

        return;

    }


    const entries =
        Object.entries(
            landCoverClassCounts
        );


    if (entries.length === 0) {

        console.warn(
            "Environmental chart could not be created because there is no land-cover data."
        );

        return;

    }


    /*
       Sort from highest to lowest.
    */

    entries.sort(
        function(a, b) {

            return b[1] - a[1];

        }
    );


    const labels =
        entries.map(
            function(entry) {

                return entry[0];

            }
        );


    const values =
        entries.map(
            function(entry) {

                return entry[1];

            }
        );


    const colours =
        labels.map(
            function(label) {

                return landCoverClassColors[
                    label
                ];

            }
        );


    new Chart(

        chartElement,

        {

            type: "bar",

            data: {

                labels: labels,

                datasets: [

                    {

                        label:
                            "Number of Observations",

                        data:
                            values,

                        backgroundColor:
                            colours,

                        borderWidth: 1

                    }

                ]

            },


            options: {

                responsive: true,

                maintainAspectRatio:
                    false,

                plugins: {

                    legend: {

                        display: false

                    },

                    title: {

                        display: true,

                        text:
                            "2024 Land-Cover Observations by Class"

                    },

                    tooltip: {

                        callbacks: {

                            label:
                                function(context) {

                                    return (

                                        `${context.raw} observations`

                                    );

                                }

                        }

                    }

                },


                scales: {

                    y: {

                        beginAtZero: true,

                        title: {

                            display: true,

                            text:
                                "Number of Observations"

                        }

                    },


                    x: {

                        title: {

                            display: true,

                            text:
                                "Land-Cover Class"

                        }

                    }

                }

            }

        }

    );


    console.log(
        "Real environmental indicator chart created successfully."
    );

}


/* =========================================================
   21. LAND-USE DOUGHNUT CHART
   ========================================================= */

/*
   This chart also uses the REAL observation counts.

   To keep the chart readable, the 10 largest classes
   are displayed individually and all remaining classes
   are grouped into "Other".
*/

function createLandUseChart() {

    const chartElement =
        document.getElementById(
            "landUseChart"
        );


    if (!chartElement) {

        console.warn(
            "landUseChart canvas was not found."
        );

        return;

    }


    const entries =
        Object.entries(
            landCoverClassCounts
        );


    if (entries.length === 0) {

        console.warn(
            "Land-use chart could not be created because there is no land-cover data."
        );

        return;

    }


    /*
       Sort from highest to lowest.
    */

    entries.sort(
        function(a, b) {

            return b[1] - a[1];

        }
    );


    /*
       Select the top 10 classes.
    */

    const topClasses =
        entries.slice(
            0,
            10
        );


    /*
       Calculate remaining classes.
    */

    const otherCount =
        entries
            .slice(10)
            .reduce(

                function(
                    total,
                    entry
                ) {

                    return (
                        total +
                        entry[1]
                    );

                },

                0

            );


    /*
       Prepare labels and values.
    */

    const labels =
        topClasses.map(
            function(entry) {

                return entry[0];

            }
        );


    const values =
        topClasses.map(
            function(entry) {

                return entry[1];

            }
        );


    /*
       Add Other.
    */

    if (
        otherCount > 0
    ) {

        labels.push(
            "Other"
        );


        values.push(
            otherCount
        );

    }


    /*
       Match chart colours to map colours.
    */

    const colours =
        labels.map(
            function(label) {

                if (
                    label === "Other"
                ) {

                    return "#999999";

                }


                return landCoverClassColors[
                    label
                ];

            }
        );


    /*
       Create doughnut chart.
    */

    new Chart(

        chartElement,

        {

            type:
                "doughnut",

            data: {

                labels:
                    labels,

                datasets: [

                    {

                        label:
                            "2024 Land-Cover Observations",

                        data:
                            values,

                        backgroundColor:
                            colours,

                        borderColor:
                            "#ffffff",

                        borderWidth:
                            2

                    }

                ]

            },


            options: {

                responsive:
                    true,

                maintainAspectRatio:
                    false,

                plugins: {

                    legend: {

                        position:
                            "bottom"

                    },

                    title: {

                        display:
                            true,

                        text:
                            "2024 Land-Cover Observation Distribution"

                    },

                    tooltip: {

                        callbacks: {

                            label:
                                function(context) {

                                    const label =
                                        context.label ||
                                        "";

                                    const value =
                                        context.raw ||
                                        0;


                                    return (

                                        `${label}: ${value} observations`

                                    );

                                }

                        }

                    }

                }

            }

        }

    );


    console.log(
        "Real land-use doughnut chart created successfully."
    );

}


/* =========================================================
   22. APPLICATION STATUS
   ========================================================= */

console.log(
    "GeoMonitor Zimbabwe dashboard initialised successfully."
);


console.log(
    "Leaflet map, province boundaries, land-cover observations and charts are ready."
);
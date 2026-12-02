// Peter Maffei - GEOG 182C Advanced Remote Sensing

//Create an empty panel in which to arrange widgets.
//The layout is vertical flow by default.
var panel = ui.Panel({style: {width: '450px'}});
  // Add labels with some text
  var label1 = ui.Label({
    value: 'NDVI and Image Explorer',
    style: {fontWeight: 'bold', color: 'black', fontSize: '18px'}
  });
var label2 = ui.Label({
  value: "Created by Peter Maffei for Dr. Bo Zhou's Advanced Remote Sensing @ UCLA.",
  style: {color: 'gray', fontSize: '12px'}
});

  var label3 = ui.Label({
    value: 'For more information please email pmaffei@ucla.edu.',
    style: {color: 'gray', fontSize: '12px'}
  });
  var label4 = ui.Label({
    value: 'Please Select a Country, State, County and Year',
    style: {fontWeight: '300'}
  });

// Add labels to the panel
panel.add(label1).add(label2).add(label3).add(label4);

// Temporal
// Define date range
// Date slider is weird in that only fixed interval could be selected, thus the weird dates.
var start = ee.Date.fromYMD(2013, 1, 1); 
var end = ee.Date.fromYMD(2023, 12, 31);

// Define the geographic boundaries for GBL0
var country = gbl0.aggregate_array('ADM0_NAME');
var countryName = gbl0.reduceColumns(ee.Reducer.toList(),['ADM0_NAME']).get('list');

// Define the geographic boundaries for GBL1
var state = gbl1.aggregate_array('ADM1_NAME');
var stateName = gbl1.reduceColumns(ee.Reducer.toList(),['ADM1_NAME']).get('list');

// Define the geographic boundaries for GBL2
var county = gbl2.aggregate_array('ADM2_NAME');
var countyName = gbl2.reduceColumns(ee.Reducer.toList(),['ADM2_NAME']).get('list');

// Function to calculate NDVI
function NDVI(image) {
  var ndvi = image.normalizedDifference(['SR_B5', 'SR_B4']).rename('NDVI');
  return image.addBands(ndvi);
}

//Add legend to map 
function createNDVILegend(colors, names) {
  //Legend panel
  var legend = ui.Panel({
    style: {
      position: 'bottom-left',
      padding: '8px',
      backgroundColor: 'white'
    }
  });

  // Legend title
  var legendTitle = ui.Label({
    value: 'NDVI Legend',
    style: {
      fontWeight: 'bold',
      fontSize: '16px',
      margin: '0 0 4px 0',
      padding: '0'
    }
  });

  // Add legend title to the panel
  legend.add(legendTitle);

  // Styles for legend 
  for (var i = 0; i < colors.length; i++) {
    var colorBox = ui.Label({
      style: {
        backgroundColor: colors[i],
        padding: '8px',
        margin: '0 8px 4px 0'
      }
    });

    var description = ui.Label({
      value: names[i],
      style: { margin: '0 0 4px 0' }
    });

    legend.add(ui.Panel([colorBox, description], ui.Panel.Layout.Flow('horizontal')));
  }

  return legend;
}

// Add NDVI legend to Map 
function addNDVILegendToMap() {
  // Define legend colors and names
  var colors = ['green', 'white', 'blue'];
  var names = ['High NDVI (1)', 'Medium NDVI (0)', 'Low NDVI (-1)'];

  // create legend 
  var legend = createNDVILegend(colors, names);

  // Add legend to map
  Map.add(legend);
}


// Define a function to add the boundary to the map
// Add landsat 8 image based on location and time
function mapMaking(country, state, county, range, showNDVI){
  Map.clear();
  // Go to the selected county and tract
  var roi = gbl2.filter(
    ee.Filter.and(
      ee.Filter.eq('ADM0_NAME', country),
      ee.Filter.eq('ADM1_NAME', state),
      ee.Filter.eq('ADM2_NAME', county)
    )
  );
  // Center on the selected map boundary
  Map.centerObject(roi, 10);
  
var bands = ['SR_B5', 'SR_B4', 'SR_B3', 'SR_B2', 'QA_PIXEL'];

// Function to convert DN to SR
function dnToSr(image) { 
  return image
    .select(bands)
    // Multiply Scale
    .multiply(0.0000275)
    // Add Offset
    .add(-0.2)
}

function clrMsk(image){
  // Bitmask for clear pixels
  var QABits = 6;
  // Select the pixel QA band (Different between collections)
  var clear = image.select('QA_PIXEL')
    // bitwiseAnd to isolate to this particular bit location 
    .bitwiseAnd(Math.pow(2, QABits))
    // Shift to the first position to retrieve the value
    .rightShift(QABits) 
    // Use only pixels that are clear
    .eq(1);
  return image
    .select(bands)
    .updateMask(clear)
}

//Filter LANDSAT image collection by location and time
var ls8SrComp = ls8Sr
  .filterBounds(roi)
  .filterDate(range.start(), range.end())
  .map(clrMsk)
  .map(dnToSr)
  .map(NDVI)
  .median()
  .select(bands.concat('NDVI'))
  .clip(roi);
var vizParams = {bands: ['SR_B4', 'SR_B3', 'SR_B2'], max: 0.3}

var ndviParams = {
  min: -1.0,
  max: 1.0,
  palette: ['blue', 'white', 'green']
  };
 
  // Define the boundary layer
  var l0 = ui.Map.Layer(roi,{}, 'Selected County Boundary', true);
  // Define the LANDSAT image layer
  var l1 = ui.Map.Layer(ls8SrComp, vizParams, 'LANDSAT imagery', true);
  //Define NDVI layer
  var l2 = ui.Map.Layer(ls8SrComp.select('NDVI'), ndviParams, 'NDVI', false);
    
  // Add layer to map
  Map.layers().set(0, l0);
  Map.layers().set(1, l1);
  Map.layers().set(2, l2);
  
  // Add the NDVI legend to the map
  addNDVILegendToMap(); 
  
}

// Build country, state county and date architecture 
country
  .evaluate(function(country) {
    var usaIndex = country.indexOf('United States of America');
    var usaCountry = usaIndex !== -1 ? country.splice(usaIndex, 1) : [];
    country.sort();//alphabetical order
        if (usaCountry.length > 0) {
      country.unshift(usaCountry[0]);// USA at top of list
    }
    var countrySelect = ui.Select({
      items: country,
      placeholder: 'Select Country',
      onChange: function(country){
        var countrySelect = gbl1.filter(ee.Filter.eq('ADM0_NAME', country));
        var state = countrySelect.aggregate_array('ADM1_NAME')
        // List states
        state
          .evaluate(function(state) {
            state.sort();
            var stateSelect = ui.Select({
              items: state,
              placeholder: 'Select State', 
              onChange: function(state){
                var stateSelect = gbl2.filter(ee.Filter.eq('ADM0_NAME', country)).filter(ee.Filter.eq('ADM1_NAME', state));
                var county = stateSelect.aggregate_array('ADM2_NAME');
                // List Counties
                county
                  .evaluate(function(county){
                    county.sort();
                    var countySelect = ui.Select({
                      items: county,
                      placeholder: 'Select County',
                      onChange: function(county){
                      ee.DateRange(start, end)
                        .evaluate(function(range) {
                          var dateSlider = ui.DateSlider({
                            start: range.dates[0],
                            //end: range['dates'][1],
                            end: range.dates[1],
                            value: null,
                            period: 365,
                            style: { width: '420px' },
                            onChange: function(range){
                              mapMaking(country, state, county, range);
                            }
                          });
                          panel.widgets().set(7, ui.Label('Select Year: 2013-2023'));
                          panel.widgets().set(8, dateSlider);
                        });
                      }
                    });
                    panel.widgets().set(6, countySelect);
                  });
              }
            });
            panel.widgets().set(5, stateSelect);
          })
      }
    });
    panel.widgets().set(4, countrySelect);
  });

ui.root.add(panel);

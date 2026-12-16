window.fc_deploy = function (bodyContentId) {
  var form = document.getElementById("fc-form");
  var bodyField = document.getElementById("fc-body");
  var termsField = document.getElementById("fc-terms");
  if (!form || !bodyField || !termsField) return;
  bodyField.value = getContent(bodyContentId);
  termsField.value = getContent("tandc_content");
  form.submit();
};
